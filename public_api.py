"""Public preview API; no diary data is stored by this service."""
import asyncio, base64, hmac, json, os, re, time
from collections import defaultdict, deque
from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import websockets
import server
import metrics
import diagnostics

app=FastAPI(docs_url=None,redoc_url=None,openapi_url=None)
origin=os.environ.get('FRONTEND_ORIGIN','').rstrip('/')
if origin:
    app.add_middleware(CORSMiddleware, allow_origins=[origin], allow_methods=['GET','POST'], allow_headers=['Content-Type','X-Preview-Code','X-Metrics-Admin'])
RATE=defaultdict(deque)
GLOBAL_RATE=deque()
METRICS_RATE=defaultdict(deque)

def limit(host, summary=False):
    now=time.monotonic();q=RATE[(host,summary)]
    while q and now-q[0]>60:q.popleft()
    while GLOBAL_RATE and now-GLOBAL_RATE[0]>3600:GLOBAL_RATE.popleft()
    if len(q)>=(2 if summary else 10) or len(GLOBAL_RATE)>=60:return False
    q.append(now);GLOBAL_RATE.append(now)
    return True

def metrics_limit(host):
    now=time.monotonic();q=METRICS_RATE[host]
    while q and now-q[0]>60:q.popleft()
    if len(q)>=120:return False
    q.append(now);return True

@app.get('/health')
def health():return {'ok':True}

@app.post('/metrics/trace')
@app.post('/metrics/event')
async def metrics_event(request:Request):
    if not origin or request.headers.get('origin')!=origin:return JSONResponse({'ok':False},403)
    if not metrics_limit(request.client.host):return JSONResponse({'ok':False},429)
    try:
        chunks=[];size=0
        async for chunk in request.stream():
            size+=len(chunk)
            if size>2048:raise ValueError('too long')
            chunks.append(chunk)
        data=json.loads(b''.join(chunks))
        store=metrics.put_trace if request.url.path=='/metrics/trace' else metrics.put
        await asyncio.to_thread(store,data)
        return {'ok':True}
    except (ValueError,TypeError):return JSONResponse({'ok':False},400)
    except Exception:return JSONResponse({'ok':False},503)

@app.post('/metrics/delete')
async def metrics_delete(request:Request):
    if not origin or request.headers.get('origin')!=origin:return JSONResponse({'ok':False},403)
    if not metrics_limit(request.client.host):return JSONResponse({'ok':False},429)
    try:
        if int(request.headers.get('content-length','0'))>256:return JSONResponse({'ok':False},413)
        chunks=[];size=0
        async for chunk in request.stream():
            size+=len(chunk)
            if size>256:return JSONResponse({'ok':False},413)
            chunks.append(chunk)
        data=json.loads(b''.join(chunks))
        if not isinstance(data,dict) or set(data)!={'visitor_id'}:raise ValueError('invalid')
        await asyncio.to_thread(metrics.delete,data['visitor_id']);return {'ok':True}
    except (ValueError,TypeError):return JSONResponse({'ok':False},400)
    except Exception:return JSONResponse({'ok':False},503)

@app.post('/metrics/lookup')
@app.post('/metrics/summary')
async def metrics_summary(request:Request):
    expected=os.environ.get('METRICS_ADMIN_TOKEN',''); supplied=request.headers.get('x-metrics-admin','')
    if not origin or request.headers.get('origin')!=origin or len(expected)<24 or not hmac.compare_digest(expected,supplied):return JSONResponse({'ok':False},403)
    if not limit(request.client.host):return JSONResponse({'ok':False},429)
    try:
        if request.url.path.endswith('/lookup'):
            raw=bytearray()
            async for chunk in request.stream():
                if len(raw)+len(chunk)>128:return JSONResponse({'ok':False},413)
                raw.extend(chunk)
            data=json.loads(raw)
            if not isinstance(data,dict) or set(data)!={'trace_id'}:raise ValueError()
            return {'ok':True,'data':await asyncio.to_thread(metrics.lookup_trace,data['trace_id'])}
        return {'ok':True,'data':await asyncio.to_thread(metrics.summary)}
    except (ValueError,TypeError):return JSONResponse({'ok':False},400)
    except Exception:return JSONResponse({'ok':False},503)

_writes=set()

def report_trace(meta, kind, outcome, start, marks):
    if not meta:return
    entry=dict(meta=meta,kind=kind,outcome=outcome,elapsed=min(600000,round((time.monotonic()-start)*1000)),marks=dict(marks))
    async def write():
        try:await asyncio.to_thread(metrics.put_trace,entry,'server')
        except Exception:pass  # Diagnostics must never interrupt a diary request.
    task=asyncio.create_task(write())
    _writes.add(task)
    task.add_done_callback(_writes.discard)

@app.post('/api/{kind}')
async def api(kind:str, request:Request):
    if not origin or request.headers.get('origin')!=origin:return JSONResponse({'ok':False,'error':'请求来源不被允许'},403)
    if kind not in ('ai','review'):return JSONResponse({'ok':False,'error':'此功能暂不可用'},404)
    meta=None; op=None; outcome='unknown'; start=time.monotonic(); marks={'server_start':0}
    token=diagnostics.current.set(None)
    try:
        byte_limit=256000 if kind=='ai' else 100000
        if int(request.headers.get('content-length','0'))>byte_limit:raise ValueError('请求过长')
        chunks=[];size=0
        async for chunk in request.stream():
            size+=len(chunk)
            if size>byte_limit:raise ValueError('请求过长')
            chunks.append(chunk)
        raw=b''.join(chunks)
        d=json.loads(raw)
        if not isinstance(d,dict):raise ValueError('请求格式不正确')
        op={'chat':'chat','conversation_summary':'summary'}.get(d.get('kind')) if isinstance(d.get('kind'),str) else None
        raw_meta=d.pop('_diag',None)
        if op and kind=='ai' and raw_meta is not None:
            try:meta=metrics.trace_meta(raw_meta)
            except ValueError:pass
        if meta:
            diagnostics.current.set(marks)
            report_trace(meta,op,'pending',start,marks)
        if not limit(request.client.host,kind=='ai' and d.get('kind')=='conversation_summary'):
            outcome='quota'
            return JSONResponse({'ok':False,'error':'当前请求频繁或共享额度已满，请稍后再试'},429)
        if kind=='review':result=await asyncio.to_thread(server.weekly_review,d.get('entries'))
        else:
            result=await asyncio.to_thread(server.diary_ai,d)
        outcome='ok'
        return {'ok':True,'data':result}
    except ValueError as e:
        outcome='format' if 'retry' in marks or 'model_ms' in marks or isinstance(e,json.JSONDecodeError) else 'invalid'
        return JSONResponse({'ok':False,'error':str(e)},400)
    except Exception:
        outcome='upstream'
        return JSONResponse({'ok':False,'error':'服务连接失败，请稍后重试'},502)
    finally:
        diagnostics.current.reset(token)
        report_trace(meta,op,outcome,start,marks)

@app.websocket('/realtime')
async def realtime(ws:WebSocket):
    if not origin or ws.headers.get('origin')!=origin or not limit(ws.client.host):
        await ws.close(code=1008);return
    await ws.accept()
    meta=None; start=time.monotonic(); marks={}; outcome='socket'
    def stamp(name):
        if name not in marks:marks[name]=min(600000,round((time.monotonic()-start)*1000))
    try:
        if ws.query_params.get('diag')=='1':
            packet=await asyncio.wait_for(ws.receive_text(),5)
            if len(packet)<=256:
                try:meta=metrics.trace_meta(json.loads(packet))
                except (TypeError,ValueError):pass
            report_trace(meta,'voice','pending',start,marks)
        workspace=os.environ.get('ALIYUN_WORKSPACE_ID','');api_key=os.environ.get('ALIYUN_API_KEY','')
        if not re.fullmatch(r'[A-Za-z0-9_-]+',workspace) or not api_key:raise ValueError('语音服务未配置')
        url='wss://'+workspace+'.cn-beijing.maas.aliyuncs.com/api-ws/v1/realtime?model=qwen3-asr-flash-realtime'
        upstream_start=time.monotonic()
        async with websockets.connect(url,additional_headers={'Authorization':'Bearer '+api_key,'OpenAI-Beta':'realtime=v1'},open_timeout=15,max_size=1024*1024) as remote:
            await remote.send(json.dumps({'event_id':'setup','type':'session.update','session':{'input_audio_format':'pcm','sample_rate':16000,'turn_detection':{'type':'server_vad','threshold':0.2,'silence_duration_ms':800}}}))
            stamp('upstream_ready')
            await ws.send_json({'type':'ready','upstream_ms':round((time.monotonic()-upstream_start)*1000)})
            async def up():
                end=time.monotonic()+135;total=0
                while time.monotonic()<end:
                    msg=await asyncio.wait_for(ws.receive(),timeout=max(1,end-time.monotonic()))
                    if msg['type']=='websocket.disconnect':return
                    if msg.get('bytes') is not None:
                        audio=msg['bytes'];total+=len(audio)
                        if len(audio)>65536 or total>16000*2*125:return
                        stamp('upstream_audio')
                        await remote.send(json.dumps({'event_id':'audio','type':'input_audio_buffer.append','audio':base64.b64encode(audio).decode('ascii')}))
                    elif msg.get('text')=='finish':
                        await remote.send(json.dumps({'event_id':'end','type':'session.finish'}));return
            async def down():
                nonlocal outcome
                async for message in remote:
                    event=json.loads(message); t=event.get('type','')
                    if t in ('conversation.item.input_audio_transcription.text','conversation.item.input_audio_transcription.completed','session.finished','error'):
                        if t.endswith(('.text','.completed')) and any(event.get(k) for k in ('text','stash','transcript')):stamp('upstream_text')
                        if t=='session.finished':
                            stamp('upstream_end');outcome='ok'
                        if t=='error':outcome='upstream'
                        await ws.send_json({k:event.get(k) for k in ('type','item_id','text','stash','transcript') if k in event})
                        if t in ('session.finished','error'):return
            a=asyncio.create_task(up());b=asyncio.create_task(down())
            done,_=await asyncio.wait([a,b],return_when=asyncio.FIRST_COMPLETED)
            if a in done and not b.done():
                try:await asyncio.wait_for(b,timeout=20)
                except Exception:pass
            for task in (a,b):
                if not task.done():task.cancel()
    except WebSocketDisconnect:
        outcome='socket'
    except Exception:
        outcome='upstream'
        try:await ws.send_json({'type':'error'})
        except Exception:pass
    finally:
        report_trace(meta,'voice',outcome,start,marks)
        try:await ws.close()
        except Exception:pass
