import bcrypt from 'bcryptjs'
import { env } from '../config/env.js'
import { db } from '../db/knex.js'

async function main() {
  const email = env.ADMIN_EMAIL
  const password = env.ADMIN_PASSWORD

  if (!email || !password) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set to seed admin')
  }

  const password_hash = await bcrypt.hash(password, 10)

  const existing = await db('users').where({ email }).first()
  if (existing) {
    await db('users').where({ id: existing.id }).update({ password_hash, role: 'ADMIN' })
    console.log(`Updated admin user: ${email}`)
    return
  }

  await db('users').insert({ email, password_hash, role: 'ADMIN' })
  console.log(`Created admin user: ${email}`)
}

main()
  .then(() => db.destroy())
  .catch((err) => {
    console.error(err)
    return db.destroy().finally(() => process.exit(1))
  })

