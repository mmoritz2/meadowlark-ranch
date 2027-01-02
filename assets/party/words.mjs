/* What the eight riders say at a party. Short, so that one can read it while riding. */
export const WORDS={
 'Willowbrook':{hi:['Hazel heard there is cake!','A party! We rode as fast as we could!'],play:'Come on, one more game!',out:'Too fast again. Oh, Hazel!',won:'Hazel, we did it!',oops:'Hazel never stands still!',found:'You found us! That was quick.',bye:'Best party ever! Hazel says so too.'},
 'Copper Creek':{hi:['Penny brought a present!','We saw the lights from the road!'],play:'Round and round, that is what Penny likes!',out:'Next time we take the inside!',won:'Round the corner and first!',oops:'Oh, Penny, your nose moved!',found:'Found! Penny sneezed, right?',bye:'Thank you for asking us!'},
 'Thistledown':{hi:['Small pony, big appetite!','Is that cake for Bramble?'],play:'Bramble is not tired at all!',out:'Short legs. Well, more cake for us!',won:'Little pony wins the day!',oops:'Bramble only wanted to scratch!',found:'And I thought a small pony cannot be seen!',bye:'Bramble ate four pieces. Thank you!'},
 'Ash Hollow':{hi:['I have not danced in years.','What a fine evening for a ride.'],play:'The old horse wants another round!',out:'I sit by the music. That is the best place.',won:'Well, well. The old ones still have it!',oops:'My knee moved. It does that.',found:'You have good eyes, my friend.',bye:'You made an old rider very happy.'},
 'Redgate':{hi:['Comet and I have come to win.','Nice flags. Where do we start?'],play:'Again. This time Comet wins.',out:'What? That was my lantern!',won:'Comet! Who else?',oops:'I did NOT move. Comet did.',found:'All right. I give up. Good looking!',bye:'That was fun. Do not tell anybody I said so.'},
 'Silverbirch':{hi:['My very first party here!','Domino has a ribbon on. He may eat it.'],play:'Can we play that again? Please?',out:'Oh! I was so close!',won:'We won? Domino, we really won!',oops:'Oops! Sorry! Domino!',found:'How did you see us?',bye:'Can we come again tomorrow?'},
 'Fernmere':{hi:['Acorn smelled the cake from the woods.','Good to see you, friend.'],play:'There is time for another one.',out:'I will listen to the music, then.',won:'Acorn grew wings today!',oops:'A butterfly. Acorn had to look.',found:'We stood as still as a tree!',bye:'The woods will hear all about it.'},
 'Hollypark':{hi:['Saffron is polished from head to hoof!','Oh, look at all the lanterns!'],play:'Saffron wants to dance!',out:'Save me a piece of cake!',won:'Gold for the golden horse!',oops:'Saffron, you have to stand still!',found:'It is hard to hide a horse that shines.',bye:'The prettiest party of the year. Thank you!'}
};
export const SAY={
 count:['One','Two','Three','Four','Five','Six','Seven','Eight','Nine'],coming:'Ready or not, here I come!',
 move:{bow:'Bow!',paw:'Paw the ground!',toss:'Toss your head!',rear:'Go up!'},
 says:(name,k)=>name+' says: '+({bow:'bow!',paw:'paw the ground!',toss:'toss your head!',rear:'go up!'})[k]
};
