import React, { useCallback, useMemo, useRef, useState, useEffect } from 'react'
import {
  ReactFlow, Background, Controls, MiniMap, addEdge, useEdgesState,
  useNodesState, useReactFlow, MarkerType, ConnectionMode, getNodesBounds, getViewportForBounds
} from '@xyflow/react'
import { toPng } from 'html-to-image'
import {
  Play, Square, RotateCcw, Download, Upload, Image, Plus, MousePointer2,
  Link2, Trash2, Save, FolderOpen, Code2, PanelLeftClose, PanelRightClose,
  Workflow, ChevronDown, ChevronUp, Info, CheckCircle2, AlertCircle, Menu, X, Moon, Sun
} from 'lucide-react'
import FlowNode from './nodes.jsx'
import helloWorldExample from './examples/hello-world.json'
import inputExample from './examples/input.json'
import processExample from './examples/process.json'
import ifExample from './examples/if.json'
import whileExample from './examples/while.json'
import repeatExample from './examples/repeat.json'

const exampleLibrary = [
  { id: 'hello-world', title: 'Hello World', description: 'Display a simple greeting.', project: helloWorldExample },
  { id: 'input', title: 'Input', description: 'Ask the user for information and store it in a variable.', project: inputExample },
  { id: 'process', title: 'Process', description: 'Use variables and calculations in a process block.', project: processExample },
  { id: 'if', title: 'If / Else', description: 'Make a decision using a condition.', project: ifExample },
  { id: 'while', title: 'While Loop', description: 'Repeat while a condition is true.', project: whileExample },
  { id: 'repeat', title: 'Repeat Loop', description: 'Repeat a sequence a fixed number of times.', project: repeatExample }
]

const nodeTypes = { flowNode: FlowNode }

// Keep projects created before the single-port update fully compatible.
const normalizeProjectEdges = edges => (edges || []).map(edge => ({
  ...edge,
  sourceHandle: edge.sourceHandle === 'next-top' ? 'in' : edge.sourceHandle,
  targetHandle: edge.targetHandle === 'in-bottom' ? 'next' : edge.targetHandle
}))

const blockTypes = [
  { kind: 'start', label: 'Start', description: 'Beginning of your program', icon: '▶', group: 'Flow' },
  { kind: 'end', label: 'End', description: 'Finish your program', icon: '■', group: 'Flow' },
  { kind: 'input', label: 'Input', description: 'Ask the user for information', icon: '⌨', group: 'Data' },
  { kind: 'output', label: 'Output', description: 'Display a message or value', icon: '▤', group: 'Data' },
  { kind: 'process', label: 'Process', description: 'Calculate or change a variable', icon: '▣', group: 'Logic' },
  { kind: 'decision', label: 'If / Else', description: 'Choose a path using a condition', icon: '◇', group: 'Logic' },
  { kind: 'while', label: 'While Loop', description: 'Repeat while a condition is true', icon: '↻', group: 'Loops' },
  { kind: 'repeat', label: 'Repeat', description: 'Repeat a fixed number of times', icon: '⟳', group: 'Loops' }
]

const defaults = {
  start: { label: 'Start' },
  end: { label: 'End' },
  input: { label: 'Get input', question: 'What is your name?', variable: 'name' },
  output: { label: 'Show output', message: '"Hello, " + name' },
  process: { label: 'Calculate', expression: 'total = 10 + 5' },
  decision: { label: 'Check condition', condition: 'age >= 18' },
  while: { label: 'While condition', condition: 'count < 5' },
  repeat: { label: 'Repeat 5 times', count: '5' }
}

let idCounter = 1
const makeId = () => `block_${Date.now()}_${idCounter++}`

function AppContent() {
  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])
  const [selectedId, setSelectedId] = useState(null)
  const [connectMode, setConnectMode] = useState(false)
  const [connectSource, setConnectSource] = useState(null)
  const [logs, setLogs] = useState([{ type: 'muted', text: 'Welcome to JB FlowCode. Add blocks to begin building.' }])
  const [activeTab, setActiveTab] = useState('properties')
  const [mobilePanel, setMobilePanel] = useState('blocks')
  const [leftPanelCollapsed, setLeftPanelCollapsed] = useState(false)
  const [rightPanelCollapsed, setRightPanelCollapsed] = useState(false)
  const [showCode, setShowCode] = useState(false)
  const [consoleMinimized, setConsoleMinimized] = useState(false)
  const [showExampleLibrary, setShowExampleLibrary] = useState(false)
  const [showExportMenu, setShowExportMenu] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [darkTheme, setDarkTheme] = useState(() => {
    try { return localStorage.getItem('jb-flowcode-theme') === 'dark' } catch { return false }
  })
  useEffect(() => {
    try { localStorage.setItem('jb-flowcode-theme', darkTheme ? 'dark' : 'light') } catch {}
  }, [darkTheme])
  const [pendingInput, setPendingInput] = useState(null)
  const [inputAnswer, setInputAnswer] = useState('')
  const [runtimeVariables, setRuntimeVariables] = useState({})
  const executionRef = useRef(null)
  const fileInput = useRef(null)
  const reactFlowWrapper = useRef(null)
  const { screenToFlowPosition, fitView, getNodes, getEdges } = useReactFlow()

  const selectedNode = nodes.find(n => n.id === selectedId)

  const addBlock = useCallback((kind, position) => {
    const id = makeId()
    const data = { kind, ...defaults[kind] }
    setNodes(nds => [...nds, {
      id, type: 'flowNode', position: position || { x: 160 + (nds.length % 3) * 55, y: 100 + nds.length * 35 },
      data
    }])
    setSelectedId(id)
    setActiveTab('properties')
    return id
  }, [setNodes])

  const onConnect = useCallback((params) => {
    setEdges(eds => addEdge({
      ...params,
      type: 'smoothstep',
      animated: true,
      markerEnd: { type: MarkerType.ArrowClosed, color: '#64748b' },
      style: { stroke: '#64748b', strokeWidth: 2 }
    }, eds))
  }, [setEdges])

  const connectSelectedNodes = useCallback((sourceId, targetId) => {
    if (!sourceId || !targetId || sourceId === targetId) return
    const sourceNode = nodes.find(n => n.id === sourceId)
    const outgoing = edges.filter(e => e.source === sourceId)
    let sourceHandle = 'next'
    let label
    if (['decision', 'while', 'repeat'].includes(sourceNode?.data.kind)) {
      const used = outgoing.map(e => e.sourceHandle)
      sourceHandle = !used.includes('true') ? 'true' : !used.includes('false') ? 'false' : 'next'
      label = sourceHandle === 'true' ? 'TRUE' : sourceHandle === 'false' ? 'FALSE' : undefined
    }
    const edge = {
      id: `e_${sourceId}_${targetId}_${Date.now()}`,
      source: sourceId, target: targetId, sourceHandle,
      targetHandle: 'in', type: 'smoothstep', animated: true,
      label,
      labelStyle: { fill: '#475569', fontWeight: 700, fontSize: 10 },
      labelBgStyle: { fill: '#ffffff', fillOpacity: 0.9 },
      markerEnd: { type: MarkerType.ArrowClosed, color: '#64748b' },
      style: { stroke: '#64748b', strokeWidth: 2 }
    }
    setEdges(eds => [...eds, edge])
  }, [nodes, edges, setEdges])

  const onNodeClick = useCallback((event, node) => {
    setSelectedId(node.id)
    if (connectMode) {
      if (!connectSource) {
        setConnectSource(node.id)
        setLogs([{ type: 'info', text: `Source selected: ${node.data.label}. Now select a destination block.` }])
      } else {
        connectSelectedNodes(connectSource, node.id)
        setLogs([{ type: 'success', text: `Connection created: ${nodes.find(n => n.id === connectSource)?.data.label} → ${node.data.label}` }])
        setConnectSource(null)
        setConnectMode(false)
      }
    }
  }, [connectMode, connectSource, connectSelectedNodes, nodes])

  const onDragStart = (event, kind) => {
    event.dataTransfer.setData('application/jb-flowcode', kind)
    event.dataTransfer.effectAllowed = 'move'
  }

  const onDragOver = useCallback(event => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }, [])

  const onDrop = useCallback(event => {
    event.preventDefault()
    const kind = event.dataTransfer.getData('application/jb-flowcode')
    if (!kind) return
    const position = screenToFlowPosition({ x: event.clientX, y: event.clientY })
    addBlock(kind, position)
  }, [screenToFlowPosition, addBlock])

  const updateSelected = (key, value) => {
    setNodes(nds => nds.map(n => n.id === selectedId ? { ...n, data: { ...n.data, [key]: value } } : n))
  }

  const deleteSelected = () => {
    if (!selectedId) return
    setNodes(nds => nds.filter(n => n.id !== selectedId))
    setEdges(eds => eds.filter(e => e.source !== selectedId && e.target !== selectedId))
    setSelectedId(null)
  }

  const saveProject = () => {
    const project = { app: 'JB FlowCode', version: 1, nodes, edges }
    localStorage.setItem('jb-flowcode-project', JSON.stringify(project))
    setLogs([{ type: 'success', text: 'Project saved in this browser.' }])
  }

  const loadProject = () => {
    const saved = localStorage.getItem('jb-flowcode-project')
    if (!saved) {
      setLogs([{ type: 'warning', text: 'No saved project was found in this browser.' }])
      return
    }
    try {
      const project = JSON.parse(saved)
      setNodes(project.nodes || [])
      setEdges(normalizeProjectEdges(project.edges))
      setSelectedId(null)
      setLogs([{ type: 'success', text: 'Project loaded successfully.' }])
      setTimeout(() => fitView({ padding: 0.2 }), 50)
    } catch {
      setLogs([{ type: 'error', text: 'The saved project could not be opened.' }])
    }
  }

  const exportProject = () => {
    const project = { app: 'JB FlowCode', version: 1, nodes, edges }
    downloadBlob(new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' }), 'jb-flowcode-project.json')
  }

  const importProject = async event => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const project = JSON.parse(await file.text())
      if (!Array.isArray(project.nodes) || !Array.isArray(project.edges)) throw new Error('Invalid project')
      setNodes(project.nodes)
      setEdges(normalizeProjectEdges(project.edges))
      setSelectedId(null)
      setLogs([{ type: 'success', text: 'Project imported successfully.' }])
      setTimeout(() => fitView({ padding: 0.2 }), 50)
    } catch {
      setLogs([{ type: 'error', text: 'Invalid JB FlowCode project file.' }])
    }
    event.target.value = ''
  }

  const loadExample = (example) => {
    if (nodes.length && !window.confirm(`Load “${example.title}”? This will replace the current workspace. Save or export your work first if needed.`)) return
    const projectNodes = (example.project.nodes || []).map(node => ({
      ...node,
      selected: false,
      dragging: false,
      data: { ...node.data, running: false, runtimeValue: undefined }
    }))
    setNodes(projectNodes)
    setEdges(normalizeProjectEdges(example.project.edges || []))
    setSelectedId(null)
    setConnectMode(false)
    setConnectSource(null)
    setShowExampleLibrary(false)
    setPendingInput(null)
    setRuntimeVariables({})
    setLogs([{ type: 'success', text: `${example.title} example loaded. Press Preview to run it.` }])
    setTimeout(() => fitView({ padding: 0.22, duration: 300, minZoom: 0.1, maxZoom: 1.5 }), 100)
  }

  const exportImage = async () => {
    if (!nodes.length) {
      setLogs([{ type: 'warning', text: 'Add at least one block before exporting.' }])
      return
    }
    try {
      const bounds = getNodesBounds(nodes)
      const padding = 90
      const width = Math.max(500, Math.ceil(bounds.width + padding * 2))
      const height = Math.max(350, Math.ceil(bounds.height + padding * 2))
      const transform = getViewportForBounds(
        { x: bounds.x - padding, y: bounds.y - padding, width, height },
        width, height, 0.5, 2, 0.08
      )
      const viewport = document.querySelector('.react-flow__viewport')
      const dataUrl = await toPng(viewport, {
        backgroundColor: '#f8fafc',
        width, height,
        pixelRatio: 2,
        style: {
          width: `${width}px`,
          height: `${height}px`,
          transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.zoom})`
        }
      })
      const link = document.createElement('a')
      link.download = 'jb-flowcode-flowchart.png'
      link.href = dataUrl
      link.click()
      setLogs([{ type: 'success', text: 'Full flowchart PNG exported.' }])
    } catch (error) {
      setLogs([{ type: 'error', text: 'Image export failed. Please try again.' }])
    }
  }

  const runPreview = async () => {
    // Always reveal the output area when the user starts a preview.
    setConsoleMinimized(false)
    if (!nodes.length) {
      setLogs([{ type: 'warning', text: 'Add some blocks before running.' }])
      return
    }
    const start = nodes.find(n => n.data.kind === 'start')
    if (!start) {
      setLogs([{ type: 'error', text: 'No Start block found. Add a Start block first.' }])
      return
    }
    const vars = {}
    setRuntimeVariables({})
    setPendingInput(null)
    setInputAnswer('')
    setNodes(nds => nds.map(n => ({ ...n, data: { ...n.data, runtimeValue: undefined, running: false } })))
    setLogs([{ type: 'info', text: '▶ Program started.' }])
    executionRef.current = {
      current: start.id, vars, steps: 0, loopCounts: {}, nodes, edges
    }
    await continueExecution()
  }

  const continueExecution = async () => {
    const run = executionRef.current
    if (!run) return
    const findNext = (nodeId, handle) => run.edges.find(e => e.source === nodeId && (handle ? e.sourceHandle === handle : true))
    const nodeById = id => run.nodes.find(n => n.id === id)
    try {
      while (run.current && run.steps++ < 1000) {
        const node = nodeById(run.current)
        if (!node) throw new Error('A connected block could not be found.')
        const d = node.data
        setNodes(nds => nds.map(n => n.id === node.id ? { ...n, data: { ...n.data, running: true } } : n))
        if (d.kind === 'end') {
          setLogs(old => [...old, { type: 'success', text: '■ Program finished.' }])
          executionRef.current = null
          setNodes(nds => nds.map(n => ({ ...n, data: { ...n.data, running: false } })))
          return
        }
        if (d.kind === 'input') {
          const variable = (d.variable || 'value').trim()
          if (!/^[A-Za-z_]\w*$/.test(variable)) throw new Error(`Invalid variable name "${variable}". Use letters, numbers and underscores; do not start with a number.`)
          setPendingInput({ nodeId: node.id, question: d.question || 'Enter a value', variable, dataType: d.dataType || 'text' })
          setInputAnswer('')
          setLogs(old => [...old, { type: 'info', text: `⌨ ${d.question || 'Enter a value'} (${variable})` }])
          return
        }
        if (d.kind === 'process') {
          const lines = (d.expression || '').split('\n').map(x => x.trim()).filter(Boolean)
          for (const line of lines) {
            const assignment = line.match(/^([A-Za-z_]\w*)\s*=\s*(?!=)(.+)$/)
            if (!assignment) throw new Error(`Unsupported process instruction: ${line}. Use variable = expression.`)
            const [, name, expression] = assignment
            run.vars[name] = evaluateFlowExpression(expression, run.vars)
          }
          setRuntimeVariables({ ...run.vars })
          setNodes(nds => nds.map(n => n.id === node.id ? { ...n, data: { ...n.data, runtimeValue: Object.entries(run.vars).slice(-1).map(([k,v]) => `${k} = ${String(v)}`).join(', ') } } : n))
          setLogs(old => [...old, { type: 'success', text: `▣ ${lines.length ? lines.join('; ') : 'Process completed'}` }])
        }
        if (d.kind === 'output') {
          // Output fields use Python-style expressions: quoted text is literal,
          // and unquoted identifiers are looked up as variables.
          const expression = (d.message || '').trim()
          if (!expression) throw new Error('Output is empty. Enter quoted text or a variable name.')
          const result = evaluateFlowExpression(expression, run.vars)
          const displayValue = result === null || result === undefined ? 'None' : String(result)
          setNodes(nds => nds.map(n => n.id === node.id
            ? { ...n, data: { ...n.data, runtimeValue: displayValue } }
            : n))
          setLogs(old => [...old, { type: 'success', text: `▤ ${displayValue}` }])
        }
        if (d.kind === 'decision') {
          const condition = Boolean(evaluateFlowExpression(d.condition || 'False', run.vars))
          setLogs(old => [...old, { type: 'info', text: `◇ IF ${d.condition}: ${condition ? 'TRUE' : 'FALSE'}` }])
          const next = findNext(node.id, condition ? 'true' : 'false') || findNext(node.id, 'next')
          run.current = next?.target || null
          continue
        }
        if (d.kind === 'while') {
          const condition = Boolean(evaluateFlowExpression(d.condition || 'False', run.vars))
          const next = findNext(node.id, condition ? 'true' : 'false') || findNext(node.id, 'next')
          run.current = next?.target || null
          continue
        }
        if (d.kind === 'repeat') {
          const count = Math.max(0, Math.min(1000, Number(d.count) || 0))
          const iteration = run.loopCounts[node.id] || 0
          const repeatAgain = iteration < count
          run.loopCounts[node.id] = repeatAgain ? iteration + 1 : 0
          const next = findNext(node.id, repeatAgain ? 'true' : 'false') || findNext(node.id, 'next')
          run.current = next?.target || null
          continue
        }
        if (d.kind === 'start') setLogs(old => [...old, { type: 'success', text: '▶ Start' }])
        const next = findNext(node.id, 'next') || findNext(node.id)
        run.current = next?.target || null
      }
      if (run.steps >= 1000) throw new Error('Execution stopped after 1,000 steps to prevent an endless loop.')
      if (!run.current) {
        setLogs(old => [...old, { type: 'warning', text: 'Program stopped: no next connected block was found.' }])
        executionRef.current = null
        setNodes(nds => nds.map(n => ({ ...n, data: { ...n.data, running: false } })))
      }
    } catch (error) {
      setLogs(old => [...old, { type: 'error', text: `Runtime error: ${error.message}` }])
      executionRef.current = null
      setPendingInput(null)
      setNodes(nds => nds.map(n => ({ ...n, data: { ...n.data, running: false } })))
    }
  }

  const submitRuntimeInput = async event => {
    event.preventDefault()
    const run = executionRef.current
    if (!run || !pendingInput) return
    let value = inputAnswer
    if (pendingInput.dataType === 'int') {
      value = Number.parseInt(inputAnswer, 10)
      if (!Number.isFinite(value)) { setLogs(old => [...old, { type: 'error', text: 'Please enter a valid whole number.' }]); return }
    } else if (pendingInput.dataType === 'float') {
      value = Number(inputAnswer)
      if (!Number.isFinite(value)) { setLogs(old => [...old, { type: 'error', text: 'Please enter a valid number.' }]); return }
    }
    run.vars[pendingInput.variable] = value
    setRuntimeVariables({ ...run.vars })
    setNodes(nds => nds.map(n => n.id === pendingInput.nodeId ? { ...n, data: { ...n.data, runtimeValue: value } } : n))
    setLogs(old => [...old, { type: 'success', text: `${pendingInput.variable} = ${JSON.stringify(value)}` }])
    const currentNode = run.nodes.find(n => n.id === pendingInput.nodeId)
    const next = run.edges.find(e => e.source === currentNode.id && (e.sourceHandle === 'next' || !e.sourceHandle))
    run.current = next?.target || null
    setPendingInput(null)
    setInputAnswer('')
    await continueExecution()
  }

  const clearWorkspace = () => {
    if (!window.confirm('Clear all blocks and connections?')) return
    setNodes([])
    setEdges([])
    setSelectedId(null)
    setLogs([{ type: 'muted', text: 'Workspace cleared. Start building a new flowchart.' }])
  }

  const codePreview = useMemo(() => {
    const lines = ['# Python-style code preview generated from your blocks', '']
    nodes.forEach(n => {
      const d = n.data
      if (d.kind === 'start') lines.push('# START')
      if (d.kind === 'end') lines.push('# END')
      if (d.kind === 'input') lines.push(`${d.variable || 'value'} = input("${d.question || 'Enter a value'}")`)
      if (d.kind === 'process') lines.push(d.expression || '# Add a calculation')
      if (d.kind === 'output') lines.push(`print(${d.message || '"Output"'})`)
      if (d.kind === 'decision') lines.push(`if ${d.condition || 'condition'}:`)
      if (d.kind === 'while') lines.push(`while ${d.condition || 'condition'}:`)
      if (d.kind === 'repeat') lines.push(`for _ in range(${d.count || 5}):`)
    })
    return lines.join('\n')
  }, [nodes])

  const grouped = ['Flow', 'Data', 'Logic', 'Loops']

  return (
    <div className={`app-shell ${darkTheme ? 'dark-theme' : ''}`}>
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><Workflow size={23} /></div>
          <div><strong>JB FlowCode</strong><span>Visual Programming Studio</span></div>
        </div>
        <button
          className="mobile-menu-toggle"
          onClick={() => setMobileMenuOpen(value => !value)}
          aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileMenuOpen}
        >{mobileMenuOpen ? <X size={21}/> : <Menu size={21}/>}</button>
        <div className={`top-actions ${mobileMenuOpen ? 'mobile-menu-open' : ''}`}>
          <button className="tool-button" onClick={saveProject} title="Save in this browser"><Save size={16}/> <span>Save</span></button>
          <button className="tool-button" onClick={loadProject} title="Load saved project"><FolderOpen size={16}/> <span>Load</span></button>
          <div className="examples-menu-wrap">
            <button className={`tool-button examples-trigger ${showExampleLibrary ? 'active' : ''}`} onClick={() => setShowExampleLibrary(value => !value)} aria-expanded={showExampleLibrary} title="Open example library"><Workflow size={16}/> <span>Examples</span><ChevronDown size={13}/></button>
            {showExampleLibrary && <>
              <button className="examples-dismiss" aria-label="Close example library" onClick={() => setShowExampleLibrary(false)} />
              <div className="examples-dropdown">
                <div className="examples-dropdown-heading"><strong>Example Library</strong><span>6 beginner projects</span></div>
                {exampleLibrary.map((example, index) => <button className="example-option" key={example.id} onClick={() => loadExample(example)}>
                  <span className="example-number">{String(index + 1).padStart(2, '0')}</span>
                  <span className="example-option-copy"><strong>{example.title}</strong><small>{example.description}</small></span>
                  <ChevronDown className="example-option-arrow" size={14}/>
                </button>)}
              </div>
            </>}
          </div>
          <div className="export-menu-wrap">
            <button className={`tool-button export-trigger ${showExportMenu ? 'active' : ''}`} onClick={() => setShowExportMenu(value => !value)} aria-expanded={showExportMenu} title="Export project or image">
              <Upload size={16}/> <span>Export as</span><ChevronDown size={13}/>
            </button>
            {showExportMenu && <>
              <button className="export-dismiss" aria-label="Close export menu" onClick={() => setShowExportMenu(false)} />
              <div className="export-dropdown">
                <button onClick={() => { setShowExportMenu(false); exportProject() }}><Download size={15}/><span><strong>Export project</strong><small>Download project as JSON</small></span></button>
                <button onClick={() => { setShowExportMenu(false); exportImage() }}><Image size={15}/><span><strong>Export as PNG</strong><small>Save flowchart as an image</small></span></button>
              </div>
            </>}
          </div>
          <button className="tool-button" onClick={() => fileInput.current?.click()} title="Import project JSON"><Download size={16}/> <span>Import</span></button>
          <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={importProject}/>
          <button className="tool-button danger-text" onClick={clearWorkspace} title="Clear workspace"><Trash2 size={16}/> <span>Clear</span></button>
          <button className="tool-button theme-toggle" onClick={() => setDarkTheme(value => !value)} title={`Switch to ${darkTheme ? 'light' : 'dark'} theme`} aria-label={`Switch to ${darkTheme ? 'light' : 'dark'} theme`}>
            {darkTheme ? <Sun size={16}/> : <Moon size={16}/>} <span>{darkTheme ? 'Light theme' : 'Dark theme'}</span>
          </button>
        </div>
      </header>

      {connectMode && <div className="connect-banner"><Link2 size={16}/> {connectSource ? 'Now click the destination block.' : 'Click the source block first, then click the destination block.'} <button onClick={() => {setConnectMode(false);setConnectSource(null)}}><X size={14}/></button></div>}

      <main className={`workspace-layout ${leftPanelCollapsed ? 'left-collapsed' : ''} ${rightPanelCollapsed ? 'right-collapsed' : ''}`}>
        {leftPanelCollapsed && <button className="panel-reopen-button reopen-left" onClick={() => setLeftPanelCollapsed(false)} title="Show blocks" aria-label="Show blocks"><PanelLeftClose size={17}/><span>Blocks</span></button>}
        {rightPanelCollapsed && <button className="panel-reopen-button reopen-right" onClick={() => setRightPanelCollapsed(false)} title="Show properties" aria-label="Show properties"><PanelRightClose size={17}/><span>Properties</span></button>}
        <aside className={`left-panel ${mobilePanel === 'blocks' ? 'mobile-visible' : ''}`}>
          <div className="panel-heading"><div><span className="eyebrow">BUILD</span><h2>Blocks</h2></div><div className="panel-heading-actions"><span className="count-pill">{blockTypes.length}</span><button className="panel-fold-button" onClick={() => { if (window.matchMedia('(max-width: 760px)').matches) setMobilePanel('canvas'); else setLeftPanelCollapsed(true) }} aria-label="Fold blocks panel" title="Fold blocks panel"><PanelLeftClose size={16}/></button></div></div>
          <p className="panel-help">Drag a block onto the canvas, or click to add it.</p>
          {grouped.map(group => (
            <section className="block-group" key={group}>
              <h3>{group}</h3>
              <div className="block-list">
                {blockTypes.filter(b => b.group === group).map(block => (
                  <button
                    key={block.kind}
                    className={`block-item block-${block.kind}`}
                    draggable
                    onDragStart={e => onDragStart(e, block.kind)}
                    onClick={() => addBlock(block.kind)}
                  >
                    <span className="block-icon">{block.icon}</span>
                    <span className="block-copy"><strong>{block.label}</strong><small>{block.description}</small></span>
                    <Plus size={15} className="block-plus"/>
                  </button>
                ))}
              </div>
            </section>
          ))}
          <div className="sidebar-tip"><Info size={15}/><span>Tip: Select <b>Connect blocks</b>, then click two blocks to create an arrow.</span></div>
        </aside>

        <section className="canvas-area" ref={reactFlowWrapper}>
          <div className="canvas-topline">
            <div><span className="canvas-title">Flowchart workspace</span><span className="canvas-subtitle">{nodes.length} blocks · {edges.length} connections</span></div>
            <div className="canvas-tools">
              <span className="canvas-status"><span/> Ready</span>
              <button className="canvas-fit-button" onClick={() => requestAnimationFrame(() => fitView({ padding: 0.25, duration: 250, minZoom: 0.1, maxZoom: 1.5 }))}><MousePointer2 size={14}/> Fit view</button>
              <button onClick={() => setShowCode(v => !v)}><Code2 size={15}/>{showCode ? 'Hide code' : 'Code preview'}</button>
              <button className={`canvas-connect-button ${connectMode ? 'active' : ''}`} onClick={() => { setConnectMode(v => !v); setConnectSource(null) }}><Link2 size={14}/>{connectMode ? 'Cancel connection' : 'Connect blocks'}</button>
              <button className="mobile-preview-button" onClick={runPreview}><Play size={14} fill="currentColor"/> Preview</button>
            </div>
          </div>
          <div className="flow-canvas" onDrop={onDrop} onDragOver={onDragOver}>
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              connectionMode={ConnectionMode.Loose}
              onNodeClick={onNodeClick}
              onPaneClick={() => { if (!connectMode) setSelectedId(null) }}
              nodeTypes={nodeTypes}
              style={{ width: '100%', height: '100%' }}
              fitView
              fitViewOptions={{ padding: 0.25, minZoom: 0.1, maxZoom: 1.5 }}
              deleteKeyCode={['Backspace', 'Delete']}
              proOptions={{ hideAttribution: true }}
              defaultEdgeOptions={{ type: 'smoothstep', animated: true, markerEnd: { type: MarkerType.ArrowClosed } }}
            >
              <Background color={darkTheme ? "#334155" : "#dbe3ee"} gap={22} size={1}/>
              <Controls position="bottom-left"/>
              <MiniMap className="flow-minimap" position="bottom-right" nodeColor={n => ({
                start:'#22c55e',end:'#ef4444',input:'#3b82f6',output:'#06b6d4',process:'#8b5cf6',decision:'#f97316',while:'#f59e0b',repeat:'#ec4899'
              }[n.data.kind] || '#94a3b8')} maskColor={darkTheme ? "rgba(0,0,0,.35)" : "rgba(15,23,42,.08)"} pannable zoomable/>
            </ReactFlow>
            {nodes.length === 0 && (
              <div className="empty-state">
                <div className="empty-icon"><Workflow size={34}/></div>
                <h2>Your flowchart starts here</h2>
                <p>Drag your first block from the left panel or choose a starter block below.</p>
                <div className="empty-actions">
                  <button onClick={() => addBlock('start')} className="starter start-starter">＋ Start</button>
                  <button onClick={() => addBlock('input')} className="starter input-starter">＋ Input</button>
                  <button onClick={() => addBlock('process')} className="starter process-starter">＋ Process</button>
                </div>
              </div>
            )}
          </div>
          {showCode && <div className="code-preview"><div className="code-head"><span><Code2 size={14}/> Python code preview</span><small>Python-style preview · supported instructions execute in the browser</small></div><pre>{codePreview}</pre></div>}
        </section>

        <aside className={`right-panel ${mobilePanel === 'properties' ? 'mobile-visible' : ''}`}>
          <div className="inspector-tabs"><button className="panel-fold-button inspector-fold" onClick={() => { if (window.matchMedia('(max-width: 760px)').matches) setMobilePanel('canvas'); else setRightPanelCollapsed(true) }} aria-label="Fold properties panel" title="Fold properties panel"><PanelRightClose size={16}/></button>
            <button className={activeTab === 'properties' ? 'selected' : ''} onClick={() => setActiveTab('properties')}>Properties</button>
            <button className={activeTab === 'arrows' ? 'selected' : ''} onClick={() => setActiveTab('arrows')}>Arrows <span>{edges.length}</span></button>
          </div>
          {activeTab === 'properties' ? (
            selectedNode ? (
              <div className="inspector-content">
                <div className="selected-block-head"><span className={`selected-type type-${selectedNode.data.kind}`}>{selectedNode.data.kind.toUpperCase()}</span><h2>Block settings</h2><p>Change the content and behaviour of this block.</p></div>
                <label className="field-label">Block name</label>
                <input className="text-field" value={selectedNode.data.label || ''} onChange={e => updateSelected('label', e.target.value)} />
                {selectedNode.data.kind === 'input' && <>
                  <label className="field-label">Question to ask</label>
                  <textarea className="text-field" rows="3" value={selectedNode.data.question || ''} onChange={e => updateSelected('question', e.target.value)}/>
                  <label className="field-label">Variable name</label>
                  <input className="text-field" value={selectedNode.data.variable || ''} onChange={e => updateSelected('variable', e.target.value)}/>
                  <p className="field-hint">This is the variable that stores the user's answer. Use it in Process and Output blocks, for example: name.</p>
                  <label className="field-label">Answer type</label>
                  <select className="text-field" value={selectedNode.data.dataType || 'text'} onChange={e => updateSelected('dataType', e.target.value)}>
                    <option value="text">Text (string)</option>
                    <option value="int">Whole number (int)</option>
                    <option value="float">Decimal number (float)</option>
                  </select>
                  <p className="field-hint">Example: name, age, score. The variable stores the answer while the program runs.</p>
                </>}
                {selectedNode.data.kind === 'output' && <>
                  <label className="field-label">Message / value to display</label>
                  <textarea className="text-field" rows="3" value={selectedNode.data.message || ''} onChange={e => updateSelected('message', e.target.value)}/>
                  <p className="field-hint">Use Python-style expressions. Put text inside quotes and write variable names without quotes. Examples: <code>"Hello, " + name</code> or <code>age</code>.</p>
                </>}
                {selectedNode.data.kind === 'process' && <>
                  <label className="field-label">Formula / instruction</label>
                  <textarea className="text-field code-field" rows="4" value={selectedNode.data.expression || ''} onChange={e => updateSelected('expression', e.target.value)}/>
                  <p className="field-hint">Example: total = price * quantity</p>
                </>}
                {['decision', 'while'].includes(selectedNode.data.kind) && <>
                  <label className="field-label">Condition</label>
                  <input className="text-field code-field" value={selectedNode.data.condition || ''} onChange={e => updateSelected('condition', e.target.value)}/>
                  <p className="field-hint">Example: age &gt;= 18</p>
                </>}
                {selectedNode.data.kind === 'repeat' && <>
                  <label className="field-label">Number of repetitions</label>
                  <input className="text-field" type="number" min="1" max="1000" value={selectedNode.data.count || '5'} onChange={e => updateSelected('count', e.target.value)}/>
                </>}
                <div className="inspector-divider"/>
                <button className="delete-button" onClick={deleteSelected}><Trash2 size={15}/> Delete this block</button>
              </div>
            ) : (
              <div className="no-selection"><div className="no-selection-icon"><MousePointer2 size={23}/></div><h3>No block selected</h3><p>Select a block on the canvas to edit its properties.</p></div>
            )
          ) : (
            <div className="arrows-list">
              <div className="selected-block-head"><h2>Connections</h2><p>Review and remove arrows between blocks.</p></div>
              {edges.length === 0 ? <p className="field-hint">No arrows yet. Use Connect blocks to create one.</p> : edges.map(edge => {
                const from = nodes.find(n => n.id === edge.source)
                const to = nodes.find(n => n.id === edge.target)
                return <div className="arrow-row" key={edge.id}><div><strong>{from?.data.label || 'Block'}</strong><span>{edge.label || 'NEXT'} → {to?.data.label || 'Block'}</span></div><button onClick={() => setEdges(es => es.filter(e => e.id !== edge.id))} title="Delete arrow"><Trash2 size={14}/></button></div>
              })}
            </div>
          )}
          <div className="inspector-footer"><span><CheckCircle2 size={14}/> Changes update instantly</span></div>
        </aside>
      </main>

      <section className={`console-panel ${consoleMinimized ? 'console-minimized' : ''}`}>
        <div className="console-heading">
          <div><Square size={14}/><strong>Output console</strong><span className="console-beta">PREVIEW</span></div>
          <div className="console-actions">
            <button onClick={() => setLogs([{type:'muted',text:'Console cleared.'}])} title="Clear console"><RotateCcw size={14}/> Clear</button>
            <button
              className="console-toggle"
              onClick={() => setConsoleMinimized(value => !value)}
              aria-label={consoleMinimized ? 'Expand output console' : 'Minimize output console'}
              title={consoleMinimized ? 'Expand console' : 'Minimize console'}
            >
              {consoleMinimized ? <ChevronUp size={15}/> : <ChevronDown size={15}/>}
              {consoleMinimized ? 'Expand' : 'Minimize'}
            </button>
          </div>
        </div>
        {!consoleMinimized && <div className="console-body">
          {logs.map((log, i) => <div className={`console-line ${log.type}`} key={i}><span className="console-prompt">{log.type === 'error' ? '×' : log.type === 'success' ? '✓' : '›'}</span>{log.text}</div>)}
          {pendingInput && <form className="runtime-input-form" onSubmit={submitRuntimeInput}>
            <label>{pendingInput.question} <small>({pendingInput.variable})</small></label>
            <div className="runtime-input-row">
              <input autoFocus value={inputAnswer} onChange={e => setInputAnswer(e.target.value)} placeholder="Type your answer..." />
              <button type="submit">Submit answer</button>
            </div>
          </form>}
          {Object.keys(runtimeVariables).length > 0 && <div className="runtime-vars"><strong>Variables</strong>{Object.entries(runtimeVariables).map(([key, value]) => <span key={key}>{key} = {JSON.stringify(value)}</span>)}</div>}
        </div>}
      </section>
      <footer className="app-footer"><span>© 2026 JB Softbox · JB FlowCode</span><span>Think visually. Build logically. Learn Python.</span><span className="stage-label">VERSION 3.5 · VISUAL EDITOR</span></footer>

      <nav className="mobile-nav">
        <button className={mobilePanel === 'blocks' ? 'active' : ''} onClick={() => setMobilePanel('blocks')}><Plus size={17}/> Blocks</button>
        <button className={mobilePanel === 'properties' ? 'active' : ''} onClick={() => setMobilePanel('properties')}><PanelRightClose size={17}/> Properties</button>
        <button className={mobilePanel === 'canvas' ? 'active' : ''} onClick={() => {
          setMobilePanel('canvas')
          requestAnimationFrame(() => fitView({ padding: 0.25, duration: 250, minZoom: 0.1, maxZoom: 1.5 }))
        }}><Workflow size={17}/> Canvas</button>
      </nav>
    </div>
  )
}


function evaluateFlowExpression(expression, variables) {
  const source = String(expression).trim()
  if (!source) return null
  const safeNames = Object.keys(variables)
  let js = source
    .replace(/\bTrue\b/g, 'true').replace(/\bFalse\b/g, 'false').replace(/\bNone\b/g, 'null')
    .replace(/\band\b/g, '&&').replace(/\bor\b/g, '||').replace(/\bnot\b/g, '!')
    .replace(/\bint\s*\(/g, 'Number.parseInt(')
    .replace(/\bfloat\s*\(/g, 'Number(')
    .replace(/\bstr\s*\(/g, 'String(')
    .replace(/\blen\s*\(/g, 'flowLen(')
    .replace(/\b(\d+)\s*\/\s*(\d+)\b/g, '($1 / $2)')
  const names = [...safeNames, 'flowLen']
  const values = [...safeNames.map(k => variables[k]), value => value == null ? 0 : value.length]
  try {
    return Function(...names, `"use strict"; return (${js});`)(...values)
  } catch (error) {
    throw new Error(`Could not evaluate "${source}". Check variable names and Python-style expression syntax. ${error.message}`)
  }
}

function interpolateFlowText(template, variables) {
  return String(template).replace(/\{([A-Za-z_]\w*)\}|\b([A-Za-z_]\w*)\b/g, (match, braced, plain) => {
    const key = braced || plain
    return Object.prototype.hasOwnProperty.call(variables, key) ? String(variables[key]) : match
  })
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function App() {
  return <AppContent/>
}
