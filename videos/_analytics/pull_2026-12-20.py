import statistics as st
D=[
("2026-12-19","JsKMatq7-rw","What If Every Mosquito Disappeared?",10082,340,15,"whatif"),
("2026-12-18","S55WscboVLA","What If You Had Rock Powers?",0,0,0,"whatif"),
("2026-12-18","BWAiBaBRNlk","What If You Mailed Yourself?",0,0,0,"whatif"),
("2026-12-18","Y8drxf2ict8","What If I Cloned Myself (homework)?",0,0,0,"whatif"),
("2026-12-18","PSQNKUusYMs","What If You Replaced WiFi With a Pigeon?",0,0,0,"whatif"),
("2026-12-18","JsFLwHsoNSc","What If I Stopped Sleeping?",0,0,0,"whatif"),
("2026-12-18","K7e4B7aNlF8","What If Every Human Disappeared at 9 AM?",1395,25,0,"whatif"),
("2026-12-17","lrNUPsr6QTQ","What If Every Human Disappeared Tomorrow? (long)",84,1,2,"long"),
("2026-12-15","17IOOZ2HEGk","Photos on Floppy Disks",1312,11,0,"whatif"),
("2026-12-14","EVmZD51XvtM","Jumped Into a Black Hole",1233,8,0,"whatif"),
("2026-12-13","J8-J1-MKxW8","What If Every Bee Disappeared?",1402,12,0,"whatif"),
("2026-12-13","qiWAE1SkLGs","They Laughed at His Rocket",1369,23,0,"laughed"),
("2026-12-12","65G-KZMLP8k","Hamster Wheel Power",1132,8,0,"whatif"),
("2026-12-11","eLWTt3UHQ6c","Cool House With Open Fridge",1461,12,1,"whatif"),
("2026-12-10","bKe1IMtCYWo","How Many Ants to Carry You",3507,12,0,"whatif"),
("2026-12-09","iJbnFkVy4gc","Charge Phone With Lightning",3818,31,3,"whatif"),
("2026-12-08","4WZfVkjw5A0","What If Every Man Disappeared?",7550,70,0,"whatif"),
("2026-12-07","uM9-WORSpJQ","What If Every Woman Disappeared?",1241,21,0,"whatif"),
("2026-12-06","GQR-aM8AOpg","Moon Without a Suit",6,1,0,"whatif"),
("2026-12-06","0NOaf2GsFNk","Earth Stopped Spinning",1403,16,0,"whatif"),
("2026-12-05","W-PIInNkjx4","Fell Through the Earth",1365,15,1,"whatif"),
("2026-12-05","447JIrgAR-8","Balloons to Lift a House",1844,21,4,"whatif"),
("2026-12-04","bftpHkv8_9A","Jensen Huang Master Plan",1393,16,0,"story"),
("2026-12-04","nc4snY4GYRI","British Spies / Dead Rats",1318,31,0,"story"),
("2026-12-03","aG9uBNwQ7p8","US Army / Bat Bombs",1271,30,0,"story"),
("2026-11-30","Nmknd3-M31Q","Ancient Deserts Made Ice",1341,25,0,"story"),
("2026-11-29","PtFLCDLj1PA","Why Dams Curve",1400,24,0,"story"),
("2026-11-28","hdbPbkNuYLw","Chocolate Bar Melted",1274,39,0,"story"),
("2026-11-28","vzrJcmlyg3s","Firefighters Light Fires",1180,22,0,"story"),
("2026-11-27","6VWse_vrGlI","Doctor Drank Bacteria",1340,39,0,"story"),
("2026-11-27","5u0nnNy_vb4","Digging Saved Leaning Tower",1272,46,0,"story"),
("2026-11-26","jp_vr_itHWM","Cut His Own Elevator Rope",1253,56,0,"story"),
("2026-11-25","3hn6aQvpSAI","Train Wheels Are Crooked",1526,51,0,"story"),
("2026-11-23","NNRoEJuzDkM","The Man Who Broke the Sky",1348,45,0,"story"),
("2026-11-22","5fdq62cUrOs","Girlfriend / Body Scent",1398,31,0,"other"),
("2026-11-21","f3gqAig6pPM","Never Throw Away Junk Mail",1256,37,0,"other"),
("2026-11-20","IGqveFnEoJU","Hospital Rule #1 Intercom",330,6,0,"horror"),
("2026-11-19","OZMvg_wRdq8","Phone Rang 3:12 AM ep2",44,1,0,"horror"),
("2026-11-17","tSxwwyYd8n8","Phone Rang 3:12 AM",195,3,0,"horror"),
("2026-11-17","p5CG9gqc1RA","Fear meter 0% / asleep",694,16,0,"horror"),
("2026-11-16","LnO1lP0C5hU","3 words / sister flatlined",1245,14,0,"horror"),
("2026-11-15","1FOof6-XAiY","Arrow Points at Your Killer",667,14,0,"horror"),
("2026-11-15","ObX0n5691MU","You See Who Likes You",111,5,0,"horror"),
("2026-11-13","CdsZCZ1BD38","Earth Gets a Second Sun",4,1,0,"whatif"),
("2025-12-05","sbx0XxSLxhI","Motivational Facts About MEN",0,0,0,"other"),
]
live=[d for d in D if d[3]>=100]
dead=[d for d in D if d[3]<100]
tv=sum(d[3] for d in D); tl=sum(d[4] for d in D); tc=sum(d[5] for d in D)
print(f"TOTAL  {len(D)} videos · {tv:,} views · {tl:,} likes · {tc} comments")
print(f"LIVE   {len(live)} · median {int(st.median([d[3] for d in live])):,} views · mean {int(st.mean([d[3] for d in live])):,}")
print(f"DEAD   {len(dead)} videos under 100 views:")
for d in dead: print(f"        {d[0]}  {d[3]:>5}  {d[2]}")
print()
band=[d for d in live if 1100<=d[3]<=1550]
print(f"THE CEILING: {len(band)} of {len(live)} live videos sit between 1,100 and 1,550 views ({100*len(band)//len(live)}%)")
print()
print("TOP 8 BY VIEWS")
for d in sorted(live,key=lambda x:-x[3])[:8]:
    print(f"  {d[3]:>6,}  {d[4]:>3} likes  {1000*d[4]/d[3]:>5.1f}/1k  {d[5]:>2}c  {d[0]}  {d[2]}")
print()
print("TOP 8 BY LIKE RATE (likes per 1,000 views, min 500 views)")
for d in sorted([x for x in live if x[3]>=500],key=lambda x:-1000*x[4]/x[3])[:8]:
    print(f"  {1000*d[4]/d[3]:>5.1f}/1k  {d[3]:>6,} views  {d[6]:<8} {d[2]}")
print()
print("BY FORMAT (live videos only)")
for f in ["whatif","story","laughed","horror","other","long"]:
    g=[d for d in live if d[6]==f]
    if not g: continue
    v=[d[3] for d in g]; lr=1000*sum(d[4] for d in g)/sum(v)
    print(f"  {f:<8} n={len(g):<3} median {int(st.median(v)):>6,}  best {max(v):>6,}  total {sum(v):>7,}  {lr:>5.1f} likes/1k")
