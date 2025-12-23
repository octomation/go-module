'use client'

// The scene of this template: the reader types the import path of their module
// and gets the commands that make the repository theirs.
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { CopyIcon } from '../kit/motion.jsx'
import './demo.css'

const TEMPLATE = 'go.octolab.org/template/module'
const EXAMPLE = 'github.com/acme/money'

// A module path the commands can take: a host with a dot, then path elements of
// letters, digits and . _ -. Nothing else reaches the shell.
const MODULE = /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[A-Za-z0-9._-]+)+$/

// A word for the shell: kept as it is when it is safe, quoted otherwise.
const quote = word => (/^[A-Za-z0-9._\/-]+$/.test(word) ? word : `'${word.replace(/'/g, `'\\''`)}'`)

function plan(input) {
  const clean = input.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '') || EXAMPLE
  if (!MODULE.test(clean)) return { ok: false, path: clean, commands: [] }
  const parts = clean.split('/')
  const name = parts[parts.length - 1]
  const repo = parts[0] === 'github.com' && parts.length >= 3 ? `${parts[1]}/${parts[2]}` : name
  return {
    ok: true,
    path: clean,
    // one chain: a step runs only when the one before it succeeded
    commands: [
      `gh repo create ${quote(repo)} --template octomation/go-module --private --clone`,
      `cd ./${quote(repo.split('/').pop())}`,
      `./Taskfile init ${quote(clean)}`,
      'make test lint',
    ],
  }
}

export function Demo() {
  const [value, setValue] = useState(EXAMPLE)
  const [done, setDone] = useState(false)
  const { ok, path, commands } = useMemo(() => plan(value), [value])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(commands.join(' &&\n  '))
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
          <button type="button" onClick={copy} disabled={!ok} data-done={done ? '' : undefined} aria-label="Copy the commands that create and rename the repository">
            <CopyIcon done={done} />
            {done ? 'copied' : 'copy all'}
          </button>
        </div>
        <ol>
          {ok ? (
            commands.map((command, i) => (
              <li key={command} data-continued={i ? '' : undefined}>
                <code>
                  {command}
                  {i < commands.length - 1 && ' &&'}
                </code>
              </li>
            ))
          ) : (
            <li className="yours-wrong">Not a module path: type a host and a path, such as {EXAMPLE}.</li>
          )}
        </ol>
        <p className="yours-note">
          On Linux, <code>init</code> stops after <code>go.mod</code>: run its steps by hand, as <Link href="/docs/#rename-the-module">Quick start</Link> shows.
        </p>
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
