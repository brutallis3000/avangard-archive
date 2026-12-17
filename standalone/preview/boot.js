// The same entry point is called by the duel and campaign interfaces.
let localGrimoire
function waitForRootSupabase(){
 return localGrimoire??=import('/standalone/preview/profile.mjs').then(m=>m.previewClient(localStorage))
}
document.querySelector('#account')?.addEventListener('click',async()=>{
 if(!confirm('Сбросить тестовые колоды, бои и прогресс Хроник в этом браузере?'))return
 const client=await waitForRootSupabase()
 client.reset()
 location.replace('/')
})
