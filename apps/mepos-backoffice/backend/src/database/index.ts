import { createInMemoryDB, InMemoryDB } from './schema.js'

let db: InMemoryDB | null = null

export function getDB(): InMemoryDB {
  if (!db) {
    db = createInMemoryDB()
  }
  return db
}

export function resetDB(): InMemoryDB {
  db = createInMemoryDB()
  return db
}
