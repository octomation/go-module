// The MDX components that pin a command to the latest release of the project,
// read from the notes in content/changelog, so that no page writes a version by
// hand. Inside <Pinned>, every vX.Y.Z of the code and the text is the version of the
// newest stable release, never a pre-release:
//
//   <Pinned>
//
//   ```sh
//   go install example.com/tool@vX.Y.Z
//   ```
//
//   </Pinned>
//
// <Release /> is the version alone, for a sentence.
import { latestStable } from '../releases.mjs'
import { pinTree, releaseText } from './text.mjs'

export function Pinned({ children }) {
  return pinTree(children, latestStable()?.version)
}

export function Release() {
  return releaseText(latestStable()?.version)
}
