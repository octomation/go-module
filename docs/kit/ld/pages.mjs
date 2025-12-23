// Every page of the site, for the sitemap: the landing, the documentation, the
// releases and each release. A date is given only where a tag gives it: a release
// is dated by its tag. The landing and the list of releases change between tags,
// and commit dates can carry any date, so they have none.
import { docsNav } from '../content.mjs'
import { releases } from '../releases.mjs'
import { absolute } from './entity.mjs'

export async function pages() {
  const docs = (await docsNav()).flatMap(group => group.items)
  return [
    { url: absolute(''), date: null },
    ...docs.map(item => ({ url: absolute(item.href), date: null })),
    { url: absolute('changelog/'), date: null },
    ...releases().map(release => ({ url: absolute(`changelog/${release.version}/`), date: release.date })),
  ]
}
