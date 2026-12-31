'use strict'
// Share the live tempo and display grades with the highlights preview.
// Every character can finish at its own time and rest until the last cut.
const {build}=require('./highlights.cjs')
build([
  ['options','checklist','gold-star','wing-warm'],
  ['chess','proofread','arms-crossed','counterexample'],
  ['rice','open-source','full-belly','eureka']
]).catch(e=>{console.error(e);process.exitCode=1})
