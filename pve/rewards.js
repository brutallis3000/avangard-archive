const awardNames=['','★ Золотая Октавия Мендар','','']
function funds(){
 const total=missions.reduce(([c,d],m,i)=>data.cleared[i]?[c+m[3],d+m[4]]:[c,d],[0,0])
 return {coins:total[0],dust:total[1]}
}
function earnedCards(){
 const result=[]
 if(data.cleared[1])result.push(63)
 if(data.cleared.every(Boolean))result.push(67)
 return result
}
function syncRewards(){
 data.cleared=missions.map((_,i)=>snapshot.wins.includes(i))
 data.won=snapshot.wins.length
 // Match hunter_step's engine. The Doctor uses the slots after the PvE catalogue.
 collection.bag=snapshot.bag.filter(i=>i===0||allIds.includes(i))
 collection.gilt=snapshot.gilt
 ids.splice(0,ids.length,...new Set(collection.bag))
}
function rewardLine(i){
 return prize(missions[i])+(!awardNames[i]?'':'<span class="awardName">'+awardNames[i]+'</span>')
}
function trophy(){
 return '<span class="trophy">'+(data.won===4?'★ Получено за всю главу':'За победу во всех актах · '+data.won+'/4')+'　<strong>Золотой Фулько Миллер</strong></span>'
}
