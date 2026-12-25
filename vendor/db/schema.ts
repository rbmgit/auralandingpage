import {sqliteTable,text,integer,real,index} from 'drizzle-orm/sqlite-core'
export const products=sqliteTable('products',{
 id:text().primaryKey(),slug:text().notNull().unique(),source:text().notNull(),name:text().notNull(),sku:text().notNull(),stock:real().notNull(),price:real(),unit:text().notNull(),cat:text().notNull(),sub:text().notNull(),brand:text().notNull(),size:text().notNull(),material:text().notNull(),search:text().notNull(),review:integer().notNull(),featured:integer().notNull(),status:text().notNull(),images:text().notNull(),description:text().notNull(),spec:text().notNull(),manual:integer().notNull(),origin:text().notNull()
},p=>[index('category_idx').on(p.status,p.cat,p.sub,p.stock),index('price_idx').on(p.price),index('sku_idx').on(p.sku),index('feature_idx').on(p.featured,p.name)])
export const settings=sqliteTable('settings',{key:text().primaryKey(),value:text().notNull()})
export const log=sqliteTable('log',{id:integer().primaryKey({autoIncrement:true}),actor:text().notNull(),time:text().notNull(),action:text().notNull(),detail:text().notNull()})
