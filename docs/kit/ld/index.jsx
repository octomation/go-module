// JSON-LD of each kind of page: one line in the page component puts the graph
// of the page into its HTML. Every graph names the site and the repository it
// presents; the page adds what it is itself.
import { absolute, ids, source, website } from './entity.mjs'

// '<' is escaped so that no text of a page can close the script.
function JsonLd({ graph }) {
  const data = { '@context': 'https://schema.org', '@graph': graph }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
}

// The landing: the repository itself.
export function HomeLd() {
  return <JsonLd graph={[website(), { ...source(), mainEntityOfPage: absolute('') }]} />
}

// A page of the documentation: an article of the site about the repository.
export function DocLd({ path, title, description }) {
  const url = absolute(path)
  const article = {
    '@type': 'TechArticle',
    '@id': `${url}#article`,
    url,
    headline: title,
    ...(description && { description }),
    inLanguage: 'en',
    isPartOf: { '@id': ids.website },
    about: { '@id': ids.source },
  }
  return <JsonLd graph={[website(), source(), article]} />
}

// The list of releases: a collection of the release notes, newest first.
export function ReleasesLd({ title, description, releases }) {
  const url = absolute('changelog/')
  const page = {
    '@type': 'CollectionPage',
    '@id': `${url}#page`,
    url,
    name: title,
    description,
    inLanguage: 'en',
    isPartOf: { '@id': ids.website },
    about: { '@id': ids.source },
    mainEntity: {
      '@type': 'ItemList',
      itemListOrder: 'https://schema.org/ItemListOrderDescending',
      numberOfItems: releases.length,
      itemListElement: releases.map((release, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: absolute(`changelog/${release.version}/`),
        name: release.title,
      })),
    },
  }
  return <JsonLd graph={[website(), source(), page]} />
}

// One release: the tagged version of the repository and the note about it.
export function ReleaseLd({ release }) {
  const url = absolute(`changelog/${release.version}/`)
  const repository = source()
  const version = {
    '@type': 'SoftwareSourceCode',
    '@id': `${url}#release`,
    name: `${repository.name} ${release.version}`,
    version: release.version,
    programmingLanguage: repository.programmingLanguage,
    isPartOf: { '@id': ids.source },
    // the tag and its release on GitHub, once the build has the tag
    ...(release.date && {
      datePublished: release.date,
      codeRepository: `${repository.codeRepository}/tree/${release.version}`,
      sameAs: [`${repository.codeRepository}/releases/tag/${release.version}`],
    }),
  }
  const note = {
    '@type': 'TechArticle',
    '@id': `${url}#article`,
    url,
    headline: release.title,
    ...(release.description && { description: release.description }),
    ...(release.date && { datePublished: release.date }),
    inLanguage: 'en',
    isPartOf: { '@id': ids.website },
    about: { '@id': version['@id'] },
  }
  return <JsonLd graph={[website(), repository, version, note]} />
}
