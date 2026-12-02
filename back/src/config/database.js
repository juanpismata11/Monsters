'use strict'

const dns = require('dns')
const mongoose = require('mongoose')

async function connectDatabase(){
  const uri = process.env.MONGODB_URI

  if(!uri) {
    throw new Error("Falta la variable MONGODB_URI en el archivo .env")
  }

  const soloDnsLocal = dns.getServers().every((s) => s === '127.0.0.1' || s === '::1')
  if(uri.startsWith('mongodb+srv://') && soloDnsLocal) {
    dns.setServers(['8.8.8.8', '1.1.1.1'])
  }

  await mongoose.connect(uri)

  console.log(`MongoDB conectado a la base: ${mongoose.connection.name}`)

}

async function disconnectDatabase() {
  await mongoose.disconnect();
}

module.exports = {
  connectDatabase,
  disconnectDatabase
}