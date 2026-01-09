/**
 * @param {import('knex').Knex} knex
 */
exports.up = async function up(knex) {
  // Previously we enforced unique(order_id, product_id) which breaks when the same product
  // is ordered in multiple sizes. Fix to unique(order_id, product_id, size).
  await knex.raw('ALTER TABLE "order_items" DROP CONSTRAINT IF EXISTS "order_items_order_id_product_id_unique";')
  await knex.raw(
    'ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_product_id_size_unique" UNIQUE ("order_id","product_id","size");',
  )
}

/**
 * @param {import('knex').Knex} knex
 */
exports.down = async function down(knex) {
  await knex.raw('ALTER TABLE "order_items" DROP CONSTRAINT IF EXISTS "order_items_order_id_product_id_size_unique";')
  await knex.raw(
    'ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_product_id_unique" UNIQUE ("order_id","product_id");',
  )
}

