import catalogUrl from '../../shared/data.json?url&no-inline'

let pending

export function loadCatalog() {
  pending ??= fetch(catalogUrl).then(async response => {
    if (!response.ok) throw new Error('catalog')
    const data = await response.json()
    if (!Array.isArray(data.roles) || !Array.isArray(data.categories)
      || !Array.isArray(data.examples) || !data.criteria) throw new Error('catalog')
    return data
  }).catch(error => {
    pending = undefined
    throw error
  })
  return pending
}

export const getRole = (data, id) => data.roles.find(role => role.id === id)
export const getCategory = (data, id) => data.categories.find(category => category.id === id)
