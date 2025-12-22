'use client'

// The scene of this template: the reader types the import path of their module
// and gets the commands that make the repository theirs.
import { useMemo, useState } from 'react'
import { CopyIcon } from '../kit/motion.jsx'
import './demo.css'

const TEMPLATE = 'go.octolab.org/template/module'

function plan(path) {
  const clean = path.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '') || 'github.com/acme/money'
  const parts = clean.split('/')
  const name = parts[parts.length - 1] || 'module'
  const repo = parts[0] === 'github.com' && parts.length >= 3 ? `${parts[1]}/${parts[2]}` : name
  return {
    path: clean,
    name,
    commands: [
      `gh repo create ${repo} --template octomation/go-module --public --clone`,
      `cd ${repo.split('/').pop()}`,
      `./Taskfile init ${clean}`,
      'make test lint',
    ],
  }
}

export function Demo() {
  const [value, setValue] = useState('github.com/acme/money')
  const [done, setDone] = useState(false)
  const { path, commands } = useMemo(() => plan(value), [value])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(commands.join('\n'))
      setDone(true)
      setTimeout(() => setDone(false), 1600)
    } catch {}
  }
  return (
    <div className="yours glow">
      <label className="yours-field">
        <span>the import path of your module</span>
        <input value={value} onChange={event => setValue(event.target.value)} spellCheck="false" autoComplete="off" autoCapitalize="off" placeholder="github.com/acme/money" />
      </label>
      <div className="yours-term">
        <div className="yours-bar">
          <span>terminal</span>
          <button type="button" onClick={copy} data-done={done ? '' : undefined} aria-label="Copy the commands">
            <CopyIcon done={done} />
            {done ? 'copied' : 'copy all'}
          </button>
        </div>
        <ol>
          {commands.map(command => (
            <li key={command}>
              <code>{command}</code>
            </li>
          ))}
        </ol>
      </div>
      <div className="yours-diff" aria-label="What the init command changes">
        <p>go.mod</p>
        <pre>
          <del>module {TEMPLATE}</del>
          <ins key={path}>module {path}</ins>
        </pre>
        <p>module_test.go</p>
        <pre>
          <del>. "{TEMPLATE}"</del>
          <ins key={`${path}-import`}>. "{path}"</ins>
        </pre>
      </div>
    </div>
  )
}
