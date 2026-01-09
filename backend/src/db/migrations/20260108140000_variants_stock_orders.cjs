/**
 * @param {import('knex').Knex} knex
 */
exports.up = async function up(knex) {
  // 1) Add new enum values / enums
  await knex.raw(`ALTER TYPE "order_status" ADD VALUE IF NOT EXISTS 'COMPLETED';`)

  // 2) Products: gender, type, availability flag for SECOND_HAND one-off stock
  await knex.schema.alterTable('products', (table) => {
    table
      .enu('gender', ['WOMEN', 'MEN', 'BOYS', 'GIRLS'], { useNative: true, enumName: 'product_gender' })
      .notNullable()
      .defaultTo('MEN')
    table
      .enu(
        'type',
        [
          'TSHIRT',
          'BLOUSE',
          'JEANS',
          'HOODIE',
          'JACKET',
          'DRESS',
          'SKIRT',
          'SHORTS',
          'SHOES',
          'SNEAKERS',
          'BOOTS',
          'SANDALS',
          'BAG',
          'HAT',
          'ACCESSORY',
        ],
        { useNative: true, enumName: 'product_type' },
      )
      .notNullable()
      .defaultTo('TSHIRT')

    // Used mainly for SECOND_HAND one-off availability
    table.boolean('is_available').notNullable().defaultTo(true)

    table.index(['gender'])
    table.index(['type'])
    table.index(['is_available'])
  })

  // 3) NEW products: variants stock per size
  await knex.schema.createTable('product_variants', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'))
    table.uuid('product_id').notNullable().references('products.id').onDelete('CASCADE')
    table.text('size').notNullable()
    table.integer('stock_qty').notNullable()

    table.unique(['product_id', 'size'])
    table.index(['product_id'])
  })

  // 4) Orders: completed_at
  await knex.schema.alterTable('orders', (table) => {
    table.timestamp('completed_at', { useTz: true })
  })

  // 5) Order items: size
  await knex.schema.alterTable('order_items', (table) => {
    table.text('size')
  })
}

/**
 * @param {import('knex').Knex} knex
 */
exports.down = async function down(knex) {
  await knex.schema.alterTable('order_items', (table) => {
    table.dropColumn('size')
  })

  await knex.schema.alterTable('orders', (table) => {
    table.dropColumn('completed_at')
  })

  await knex.schema.dropTableIfExists('product_variants')

  await knex.schema.alterTable('products', (table) => {
    table.dropIndex(['gender'])
    table.dropIndex(['type'])
    table.dropIndex(['is_available'])
    table.dropColumn('gender')
    table.dropColumn('type')
    table.dropColumn('is_available')
  })

  // Note: Postgres enum values cannot be removed safely; we keep them.
  await knex.raw('DROP TYPE IF EXISTS \"product_type\";')
  await knex.raw('DROP TYPE IF EXISTS \"product_gender\";')
}

