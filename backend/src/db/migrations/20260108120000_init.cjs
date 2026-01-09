/**
 * @param {import('knex').Knex} knex
 */
exports.up = async function up(knex) {
  await knex.raw('CREATE EXTENSION IF NOT EXISTS "pgcrypto";')

  await knex.schema
    .createTable('users', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'))
      table.text('email').notNullable().unique()
      table.text('password_hash').notNullable()
      table
        .enu('role', ['USER', 'ADMIN'], { useNative: true, enumName: 'user_role' })
        .notNullable()
        .defaultTo('USER')
      table.text('name')
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now())
    })
    .createTable('products', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'))
      table.text('title').notNullable()
      table
        .enu('category', ['NEW', 'SECOND_HAND'], {
          useNative: true,
          enumName: 'product_category',
        })
        .notNullable()
      table.text('description').notNullable()
      table.integer('price_cents').notNullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now())

      table.index(['category'])
    })
    .createTable('product_images', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'))
      table.uuid('product_id').notNullable().references('products.id').onDelete('CASCADE')
      table.text('path').notNullable()
      table.integer('sort_order').notNullable().defaultTo(0)

      table.index(['product_id'])
    })
    .createTable('orders', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'))
      table.uuid('user_id').references('users.id').onDelete('SET NULL')
      table.text('full_name').notNullable()
      table.text('address_line1').notNullable()
      table.text('city').notNullable()
      table.text('phone').notNullable()
      table.text('notes')
      table
        .enu('status', ['PENDING', 'PAID', 'CANCELLED'], {
          useNative: true,
          enumName: 'order_status',
        })
        .notNullable()
        .defaultTo('PENDING')
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now())

      table.index(['user_id'])
      table.index(['created_at'])
    })
    .createTable('order_items', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'))
      table.uuid('order_id').notNullable().references('orders.id').onDelete('CASCADE')
      table.uuid('product_id').notNullable().references('products.id').onDelete('RESTRICT')
      table.integer('quantity').notNullable()
      table.integer('unit_price_cents').notNullable()

      table.unique(['order_id', 'product_id'])
      table.index(['order_id'])
    })
}

/**
 * @param {import('knex').Knex} knex
 */
exports.down = async function down(knex) {
  await knex.schema
    .dropTableIfExists('order_items')
    .dropTableIfExists('orders')
    .dropTableIfExists('product_images')
    .dropTableIfExists('products')
    .dropTableIfExists('users')

  await knex.raw('DROP TYPE IF EXISTS "order_status";')
  await knex.raw('DROP TYPE IF EXISTS "product_category";')
  await knex.raw('DROP TYPE IF EXISTS "user_role";')
}

