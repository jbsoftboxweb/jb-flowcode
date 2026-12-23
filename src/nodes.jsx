import React from 'react'
import { Handle, Position } from '@xyflow/react'

const colors = {
  start: ['#dcfce7', '#166534', '#22c55e'],
  end: ['#fee2e2', '#991b1b', '#ef4444'],
  input: ['#dbeafe', '#1e40af', '#3b82f6'],
  output: ['#cffafe', '#155e75', '#06b6d4'],
  process: ['#ede9fe', '#5b21b6', '#8b5cf6'],
  decision: ['#ffedd5', '#9a3412', '#f97316'],
  while: ['#fef3c7', '#92400e', '#f59e0b'],
  repeat: ['#fce7f3', '#9d174d', '#ec4899']
}

const names = {
  start: 'START',
  end: 'END',
  input: 'INPUT',
  output: 'OUTPUT',
  process: 'PROCESS',
  decision: 'IF / ELSE',
  while: 'WHILE',
  repeat: 'REPEAT'
}

export default function FlowNode({ id, data, selected }) {
  const kind = data.kind || 'process'
  const palette = colors[kind] || colors.process
  const isTerminator = kind === 'start' || kind === 'end'
  const isDecision = kind === 'decision' || kind === 'while' || kind === 'repeat'

  return (
    <div
      className={`flow-node node-${kind} ${selected ? 'node-selected' : ''} ${data.running ? 'node-running' : ''}`}
      style={{ '--node-bg': palette[0], '--node-fg': palette[1], '--node-accent': palette[2] }}
    >
      {['input', 'output', 'process'].includes(kind) ? (
        <>
          {/* Loose connection mode lets each visible port send and receive. */}
          <Handle type="source" position={Position.Top} id="in" className="node-handle source-handle flexible-port flexible-port-top" />
          <Handle type="source" position={Position.Bottom} id="next" className="node-handle source-handle flexible-port flexible-port-bottom" />
        </>
      ) : kind !== 'start' && (
        <Handle type="target" position={Position.Top} id="in" className="node-handle target-handle" />
      )}

      {isDecision ? (
        <div className="diamond-shell">
          <div className="diamond-content">
            <span className="node-kind">{names[kind]}</span>
            <strong>{data.label || names[kind]}</strong>
            <small>{data.condition || 'Set a condition'}</small>
          </div>
        </div>
      ) : (
        <div className={`node-shape ${isTerminator ? 'terminator' : ''}`}>
          <span className="node-kind">{names[kind]}</span>
          <strong>{data.label || names[kind]}</strong>
          {(kind === 'input' || kind === 'output') && (
            <small>{data.question || data.message || (kind === 'input' ? 'Ask a question' : 'Display a result')}</small>
          )}
          {kind === 'input' && <small className="node-variable">Variable: {data.variable || 'value'}{data.runtimeValue !== undefined ? ` = ${String(data.runtimeValue)}` : ''}</small>}
          {kind === 'output' && data.runtimeValue !== undefined && <small className="node-variable">Result: {String(data.runtimeValue)}</small>}
          {kind === 'process' && <small>{data.expression || 'Add a formula'}</small>}
          {kind === 'process' && data.runtimeValue !== undefined && <small className="node-variable">{data.runtimeValue}</small>}
        </div>
      )}

      {kind !== 'end' && !isDecision && !['input', 'output', 'process'].includes(kind) && (
        <Handle type="source" position={Position.Bottom} id="next" className={`node-handle source-handle ${['input', 'output', 'process'].includes(kind) ? 'flex-source-bottom' : ''}`} />
      )}
      {isDecision && (
        <>
          {kind === 'while' ? (
            <>
              <Handle type="source" position={Position.Right} id="true" className="node-handle branch-handle true-handle" />
              <Handle type="source" position={Position.Bottom} id="false" className="node-handle branch-handle false-handle" />
            </>
          ) : (
            <>
              <Handle type="source" position={Position.Bottom} id="true" className="node-handle branch-handle true-handle" />
              <Handle type="source" position={Position.Right} id="false" className="node-handle branch-handle false-handle" />
            </>
          )}
        </>
      )}
      {isDecision && (
        <div className={`branch-labels ${kind === 'while' ? 'while-branch-labels' : ''}`}>
          <span className="input-side">INPUT</span>
          <span className="true-side">TRUE</span>
          <span className="false-side">FALSE</span>
        </div>
      )}
    </div>
  )
}
