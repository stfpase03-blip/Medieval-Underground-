export function chooseTactic(self,player,distance,cooldown){
 if(self.stamina<24)return 'rest';
 if(distance>1.8)return 'approach';
 if(player.recovery>0&&cooldown<=0&&self.recovery<=0)return 'thrust';
 if(cooldown<=0&&self.recovery<=0)return 'cut';
 return self.stamina>=35?'guard':'rest';
}
