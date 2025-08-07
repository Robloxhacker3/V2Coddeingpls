import React, { useState, useEffect, useRef } from 'react'
// Small playground UI with file tree, editor (textarea), preview iframe and terminal
import './styles.css'
import './editor.js' // helper JS loaded in the bundle (plain JS)

type FileItem = { name: string; content: string; }

const defaultFiles: FileItem[] = [
  { name: 'index.html', content: `<!doctype html>
<html><head><meta charset="utf-8"><title>Demo</title></head><body>
<h1>Hello from TSX Playground</h1>
<div id="app-root"></div>
</body></html>` },
  { name: 'style.css', content: `body { font-family: Inter, Arial, sans-serif; padding: 24px; } h1{color:#334155}` },
  { name: 'script.js', content: `console.log('script.js running')` }
]

export default function App(){
  const [files, setFiles] = useState<FileItem[]>(() => {
    try {
      const raw = localStorage.getItem('playground-files-v1')
      if(raw) return JSON.parse(raw)
    } catch(e){}
    return defaultFiles
  })
  const [current, setCurrent] = useState<string>(files[0]?.name || '')
  const [editorVal, setEditorVal] = useState<string>('')
  const iframeRef = useRef<HTMLIFrameElement|null>(null)

  useEffect(()=> {
    const f = files.find(x=>x.name===current)
    setEditorVal(f?.content ?? '')
  }, [current, files])

  useEffect(()=>{
    localStorage.setItem('playground-files-v1', JSON.stringify(files))
  }, [files])

  function createFile(){
    const name = prompt('Filename (e.g. index.html)')
    if(!name) return
    setFiles(prev=>[...prev, {name, content: ''}])
    setCurrent(name)
  }

  function saveFile(){
    setFiles(prev => prev.map(f => f.name===current ? {...f, content: editorVal} : f))
    updatePreview()
  }

  function updatePreview(){
    const htmlFile = files.find(f => f.name.toLowerCase() === 'index.html') || files.find(f=>f.name.endsWith('.html'))
    let out = htmlFile ? htmlFile.content : '<!doctype html><html><body>No HTML file</body></html>'
    const css = files.filter(f=>f.name.endsWith('.css')).map(f=>f.content).join('\n')
    const js = files.filter(f=>f.name.endsWith('.js')).map(f=>f.content).join('\n')
    if(css) out = out.replace('</head>', `<style>${css}</style></head>`)
    if(js) out = out.replace('</body>', `<script>${js}</script></body>`)
    const iframe = iframeRef.current
    if(iframe){
      iframe.srcdoc = out
    }
  }

  useEffect(()=>{ updatePreview() }, [files])

  function upload(e: React.ChangeEvent<HTMLInputElement>){
    const list = e.target.files
    if(!list) return
    const readerPromises: Promise<FileItem>[] = []
    for(let i=0;i<list.length;i++){
      const f = list[i]
      readerPromises.push(new Promise(res=>{
        const r = new FileReader()
        r.onload = ()=> res({name: f.name, content: String(r.result ?? '')})
        r.readAsText(f)
      }))
    }
    Promise.all(readerPromises).then(arr => {
      setFiles(prev => [...prev, ...arr])
    })
  }

  function share(){
    const encoded = btoa(encodeURIComponent(JSON.stringify(files)))
    const url = location.origin + location.pathname + '?w=' + encoded
    navigator.clipboard?.writeText(url)
    alert('Share link copied to clipboard')
  }

  return (
    <div className="app-grid">
      <header className="topbar">
        <div>Playground TSX</div>
        <div className="top-actions">
          <button onClick={createFile}>+ File</button>
          <button onClick={saveFile}>Save</button>
          <button onClick={updatePreview}>Run</button>
          <input type="file" multiple onChange={upload} />
          <button onClick={share}>Share</button>
        </div>
      </header>

      <aside className="sidebar">
        <div className="files-list">
          {files.map(f=>(
            <div key={f.name} className={'file-row ' + (f.name===current ? 'active' : '')} onClick={()=>setCurrent(f.name)}>
              <span className="icon">{f.name.endsWith('.html') ? '📄' : f.name.endsWith('.css') ? '🎨' : f.name.endsWith('.js') ? '🟨' : '📁'}</span>
              <span className="fname">{f.name}</span>
            </div>
          ))}
        </div>
      </aside>

      <main className="editor-area">
        <div className="editor-top">
          <div>{current || 'No file'}</div>
          <div className="editor-actions">
            <button onClick={()=>{ navigator.clipboard?.writeText(editorVal); alert('Copied') }}>Copy</button>
          </div>
        </div>
        <textarea className="editor-text" value={editorVal} onChange={(e)=>setEditorVal(e.target.value)} />
        <div className="bottom-row">
          <div className="terminal">
            <div className="term-output">Terminal (simple): open console.log in preview</div>
          </div>
          <div className="preview">
            <iframe ref={iframeRef} title="preview"></iframe>
          </div>
        </div>
      </main>
    </div>
  )
}
