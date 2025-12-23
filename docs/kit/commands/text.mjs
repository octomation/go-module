// The words around a command: the release it is pinned to, the name of the button
// that copies it and the visibility a create command chooses. Plain functions, so
// that the landing in the browser and the pages on the server say the same.
import { cloneElement, isValidElement } from 'react'

// In a command, vX.Y.Z stands for the latest release of the project. Where the
// page pins a command, the version of that release takes its place; without a
// release the placeholder stays, and says what to put there.
export const RELEASE = 'vX.Y.Z'

// The version in a sentence; with no release yet the placeholder says so.
export const releaseText = version => version || `${RELEASE} (no release is tagged yet)`

export function pin(text, version) {
  if (typeof text !== 'string') return text
  // with no release yet, a version of Go takes the newest one, and the rest says what to put there
  return version ? text.replaceAll(RELEASE, version) : text.replaceAll(`@${RELEASE}`, '@latest')
}

// The same in a tree of elements, such as a highlighted code block.
export function pinTree(node, version) {
  if (typeof node === 'string') return pin(node, version)
  if (Array.isArray(node)) return node.map(child => pinTree(child, version))
  if (isValidElement(node) && node.props.children !== undefined) return cloneElement(node, { children: pinTree(node.props.children, version) })
  return node
}

// A highlighted shell block: a line that goes on from the one before it, after
// a trailing \\, && or |, is marked, so that it shows no prompt of its own.
export function markContinued(code) {
  const lines = code?.props?.children
  if (!isValidElement(code) || !Array.isArray(lines)) return code
  let open = false
  const marked = lines.map(line => {
    if (!isValidElement(line)) return line
    const next = open ? cloneElement(line, { 'data-continued': '' }) : line
    open = /(\\|&&|\|\|?)\s*$/.test(textOf(line))
    return next
  })
  return cloneElement(code, { children: marked })
}

// The text of a tree of elements, as a reader of the page gets it.
export function textOf(node) {
  if (node == null || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (isValidElement(node)) return textOf(node.props.children)
  return ''
}

const clip = (line, size = 60) => (line.length > size ? `${line.slice(0, size - 1).trimEnd()}…` : line)

// The name of a button that copies a block of code: its first line, and how many
// follow. Two blocks on a page rarely start with the same line.
export function copyName(text) {
  const lines = String(text).replace(/\n+$/, '').split('\n')
  const first = lines.find(line => line.trim()) || ''
  const more = lines.length - 1
  return `Copy “${clip(first.trim())}”${more ? ` and ${more} more ${more === 1 ? 'line' : 'lines'}` : ''}`
}

// The visibility a gh repo create command asks for, or null when it leaves the
// choice to the person.
export function visibility(command) {
  return /\s--(public|private|internal)\b/.exec(command || '')?.[1] || null
}
