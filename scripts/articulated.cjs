'use strict'
const path=require('node:path')
const {loadImage}=require('@napi-rs/canvas')
const {make}=require('../plugins/codex-pet/public/rig/articulated.js')
const {interpolate}=require('./cel-motion.cjs')
async function articulated(id){
  const file=path.resolve(__dirname,'../plugins/codex-pet/public/rig',id+'.webp')
  return make(id,await loadImage(file),interpolate())
}
module.exports={articulated}
