# Graph Report - THE ULTIMATE VIRTUAL LIFE WORLD  (2026-12-25)

## Corpus Check
- 271 files · ~708,871 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 1 file(s) not represented in the graph (top: (none) 1)

## Summary
- 3631 nodes · 14387 edges · 128 communities (122 shown, 6 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 555 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `8bc078b4`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- createCeremonies
- classes.js
- LocalAdapter
- icon
- createHangout
- src/game/regionevents.js
- pages.yml
- src/world/data.js
- src/world/mats.js
- src/world/character.js
- toast
- server.js
- cast.js
- src/world/regions/airport.js
- hair.js
- src/world/furniture.js
- P
- createCamView
- h
- buildCity
- three
- createWork
- camera-test.mjs
- src/game/player.js
- tools/_boot.mjs
- src/world/foods3d.js
- st
- src/game/cruise.js
- care-test.mjs
- createWaterFX
- randomLook
- src/ui/jobs.js
- src/game/moments.js
- src/game/residents.js
- src/ui/bowlplay.js
- Lumora Life
- tone
- createFilmDays
- CY
- src/game/mayor.js
- src/world/flightview.js
- src/core/state.js
- randomLook
- drivePath
- src/game/cinema.js
- src/world/playground.js
- work-test.mjs
- src/ui/homedesign.js
- library-test.mjs
- homes-test.mjs
- tools/ride-test.mjs
- hotel-test.mjs
- K
- src/game/classes.js
- createRideFX
- src/ui/creator.js
- package.json
- class-test.mjs
- createSongs
- src/world/transit.js
- src/ui/festplay.js
- src/game/premiere.js
- src/world/interior.js
- src/ui/telescope.js
- beep
- src/ui/classplay.js
- src/game/school.js
- music.js
- src/game/filmdays.js
- src/game/citydays.js
- storyart.js
- src/world/badges.js
- src/world/lightrig.js
- metro-test.mjs
- src/film/fox.js
- src/main.js
- transport-test.mjs
- src/ui/passport.js
- tools/online-test.mjs
- game/metro.js
- paint
- pose
- hoods-test.mjs
- openStage
- hangout-test.mjs
- src/ui/arcadeplay.js
- src/game/pinphysics.js
- tools/cruise-test.mjs
- PI
- tools/jobs-test.mjs
- three
- buildCharacter
- tools/catalog-test.mjs
- tools/concert-test.mjs
- tools/filmdays-test.mjs
- playwright-core
- createTransit
- src/world/creatures.js
- src/ui/wonders.js
- createOnline
- src/world/themed.js
- tools/airport-test.mjs
- src/core/onetab.js
- tools/fest-test.mjs
- tools/seat-test.mjs
- src/film/posters.js
- tools/songs-test.mjs
- src/world/arcade3d.js
- tools/late-test.mjs
- src/game/nav.js
- src/world/mall.js
- tools/cinema-test.mjs
- tools/desks-test.mjs
- tools/home-test.mjs
- tools/sleep-test.mjs
- A
- tools/perf-test.mjs
- ownTown
- toon
- tools/ceremony-test.mjs
- tools/mall-test.mjs
- tools/rooms-test.mjs
- src/ui/petplay.js
- src/world/city.js
- src/world/roomtheme.js
- tools/school-test.mjs
- tools/arrivals-test.mjs

## God Nodes (most connected - your core abstractions)
1. `L()` - 382 edges
2. `h()` - 313 edges
3. `st()` - 264 edges
4. `markDirty()` - 219 edges
5. `toast()` - 201 edges
6. `toon()` - 185 edges
7. `startGame()` - 157 edges
8. `basic()` - 147 edges
9. `icon()` - 142 edges
10. `t()` - 138 edges

## Surprising Connections (you probably didn't know these)
- `enter()` --indirect_call--> `L()`  [INFERRED]
  src/film/stage.js → src/core/i18n.js
- `run()` --calls--> `createTalk()`  [EXTRACTED]
  tools/mayortalk-test.mjs → src/game/mayortalk.js
- `createMayor()` --indirect_call--> `tone()`  [INFERRED]
  src/game/mayor.js → src/game/work.js
- `findPlace()` --indirect_call--> `R()`  [INFERRED]
  src/game/mayor.js → src/ui/icons.js
- `butterfly()` --calls--> `basic()`  [EXTRACTED]
  src/world/corners3d.js → src/world/mats.js

## Import Cycles
- 5-file cycle: `src/game/player.js -> src/world/city.js -> src/world/playground.js -> src/game/work.js -> src/ui/dom.js -> src/game/player.js`

## Communities (128 total, 6 thin omitted)

### Community 0 - "createCeremonies"
Cohesion: 0.16
Nodes (26): createCeremonies(), act(), close(), drop(), finish(), hour(), join(), lift() (+18 more)

### Community 1 - "classes.js"
Cohesion: 0.17
Nodes (40): cancelSession(), createClasses(), addStudents(), drop(), dropZone(), endPlay(), finish(), hire() (+32 more)

### Community 2 - "LocalAdapter"
Cohesion: 0.09
Nodes (11): hex(), initApi(), ldb(), LocalAdapter, lput(), pbkdf2(), sanitize(), ServerAdapter (+3 more)

### Community 3 - "icon"
Cohesion: 0.07
Nodes (68): addItem(), saleNow(), staffOff(), addEgg(), careScore(), careStage(), MAX_EGGS, MAX_PETS (+60 more)

### Community 4 - "createHangout"
Cohesion: 0.19
Nodes (28): createHangout(), act(), arrive(), chat(), chime(), chooseTodo(), clearParty(), draw() (+20 more)

### Community 5 - "src/game/regionevents.js"
Cohesion: 0.06
Nodes (46): CLASSICS, filmLength(), FILMS, MADE, AGENT, BOSS, bottle(), COL (+38 more)

### Community 6 - "pages.yml"
Cohesion: 0.07
Nodes (30): runs-on, steps, concurrency, cancel-in-progress, group, environment, needs, runs-on (+22 more)

### Community 7 - "src/world/data.js"
Cohesion: 0.05
Nodes (33): bazaarGoods(), BAZAARS, read(), S(), tx(), ALL_HOME_IDS(), BOOKS, CATEGORY_NAMES (+25 more)

### Community 8 - "src/world/mats.js"
Cohesion: 0.15
Nodes (31): buildCityView(), clamp(), createKit(), frontOf(), groundLocal(), roofOn(), updatePeople(), waterLocal() (+23 more)

### Community 9 - "src/world/character.js"
Cohesion: 0.05
Nodes (85): accentOf(), ARM, BI, BODY, bodyShade(), BONES, BOX(), setLook() (+77 more)

### Community 10 - "toast"
Cohesion: 0.10
Nodes (62): pay(), priceNow(), setShop(), newspaper(), desk(), bookOf(), checkout(), createHotel() (+54 more)

### Community 11 - "server.js"
Cohesion: 0.09
Nodes (23): api(), attempts, auth(), db, DB_FILE, DEV, hashSecret(), live (+15 more)

### Community 12 - "cast.js"
Cohesion: 0.09
Nodes (43): blob(), A, CAP(), crab(), A, critter(), A, face() (+35 more)

### Community 13 - "src/world/regions/airport.js"
Cohesion: 0.09
Nodes (51): BAGS, board(), CLASSES, destinations(), destOf(), fareOf(), fareText(), gateOf() (+43 more)

### Community 14 - "hair.js"
Cohesion: 0.14
Nodes (30): braid(), bun(), BUZZ(), c01(), cache, cap(), curls(), curtain() (+22 more)

### Community 15 - "src/world/furniture.js"
Cohesion: 0.10
Nodes (37): arcadeCab(), bed(), BRIGHT, bunting(), C(), canvasTex(), CI(), curtainScreen() (+29 more)

### Community 16 - "P"
Cohesion: 0.13
Nodes (54): aquarium(), balloonBunch(), ballRack(), bathtub(), bookcase(), BX(), cart(), catTree() (+46 more)

### Community 17 - "createCamView"
Cohesion: 0.25
Nodes (19): clamp(), createCamView(), aimer(), close(), draw(), flip(), focus(), frame() (+11 more)

### Community 18 - "h"
Cohesion: 0.09
Nodes (79): getLang(), setLang(), t(), setMusicVolume(), loadInto(), newState(), saveNow(), xpForLevel() (+71 more)

### Community 19 - "buildCity"
Cohesion: 0.10
Nodes (31): ad(), buildCity(), beam(), building(), buildWindowInstances(), edgeGlow(), facadeDetail(), facadeFront() (+23 more)

### Community 20 - "three"
Cohesion: 0.26
Nodes (49): openWonder(), build(), build(), RB6, build(), C, mix(), shade() (+41 more)

### Community 21 - "createWork"
Cohesion: 0.09
Nodes (57): BREAKFAST, DAY_PASS, HFLOORS, TIERS, bubble(), bubbleTex(), colorFamily(), createWork() (+49 more)

### Community 22 - "camera-test.mjs"
Cohesion: 0.22
Nodes (8): cam(), drag(), E(), errors, inputs, [OUT = 'tools/shots', KIND = 'desktop'], wait(), zz

### Community 23 - "src/game/player.js"
Cohesion: 0.07
Nodes (27): openArea(), createCamera(), cam, createPlayer(), drive(), self, GRAVITY, groundAt (+19 more)

### Community 24 - "tools/_boot.mjs"
Cohesion: 0.04
Nodes (15): boot(), esc(), go(), near(), only, use(), zone(), V (+7 more)

### Community 25 - "src/world/foods3d.js"
Cohesion: 0.05
Nodes (90): ALL, basket(), bone(), bowl(), box(), burgerStack(), C, cake() (+82 more)

### Community 26 - "st"
Cohesion: 0.06
Nodes (77): addNews(), addXP(), changeNeeds(), earn(), markDirty(), setAway(), st(), clock() (+69 more)

### Community 27 - "src/game/cruise.js"
Cohesion: 0.15
Nodes (29): CABINS, cruise(), harbour(), here(), openCruise(), openRoute(), PORTS, progress() (+21 more)

### Community 28 - "care-test.mjs"
Cohesion: 0.26
Nodes (13): bye(), care(), check(), E(), errs, goIn(), inputs, S() (+5 more)

### Community 29 - "createWaterFX"
Cohesion: 0.31
Nodes (5): createWaterFX(), bubble(), emit(), ripple(), splash()

### Community 30 - "randomLook"
Cohesion: 0.12
Nodes (27): end(), randomLook(), bright(), CAR, carousel(), createFestival(), burst(), close() (+19 more)

### Community 31 - "src/ui/jobs.js"
Cohesion: 0.17
Nodes (31): A(), accept(), cancelShift(), clockIn(), DAY_SETS, DAYS_OPTS, decide(), GENERAL (+23 more)

### Community 32 - "src/game/moments.js"
Cohesion: 0.12
Nodes (26): ALOFT, blend(), cl(), createMoments(), play(), CROUCH, ease(), EAT (+18 more)

### Community 33 - "src/game/residents.js"
Cohesion: 0.08
Nodes (40): festNow(), LANTERN, saturdayTheme(), STALLS, stallSpot(), THEMES, ACTS, B() (+32 more)

### Community 34 - "src/ui/bowlplay.js"
Cohesion: 0.18
Nodes (30): closeness(), fallen(), FRAMES, full(), GREEN, GUTTER, marks(), PINS (+22 more)

### Community 36 - "tone"
Cohesion: 0.18
Nodes (34): tone(), bad(), cook(), dots(), good(), pop(), says(), shuffle() (+26 more)

### Community 38 - "createFilmDays"
Cohesion: 0.20
Nodes (27): filmById(), createFilmDays(), act(), ask(), choose(), close(), hour(), limoRide() (+19 more)

### Community 39 - "CY"
Cohesion: 0.16
Nodes (23): armchair(), beanbag(), bench(), chair(), chandelier(), coffeeTable(), CY(), diningSet() (+15 more)

### Community 40 - "src/game/mayor.js"
Cohesion: 0.07
Nodes (53): MAYOR, CORNERS, civic(), createMayor(), book(), check(), drop(), findPlace() (+45 more)

### Community 41 - "src/world/flightview.js"
Cohesion: 0.15
Nodes (21): bake(), block(), boat, flightView(), fuji(), G(), GROUND, hill() (+13 more)

### Community 42 - "src/core/state.js"
Cohesion: 0.04
Nodes (75): bus, handlers, canAfford(), clamp(), getShop(), S, SAVE_VERSION, S (+67 more)

### Community 43 - "randomLook"
Cohesion: 0.14
Nodes (20): drums(), easel(), easelTex(), furnishCommunity(), furnishStage(), guitar(), HUNT, mirrorTex() (+12 more)

### Community 44 - "drivePath"
Cohesion: 0.16
Nodes (13): createTaxi(), arrive(), board(), clear(), farPoint(), fast(), self, show() (+5 more)

### Community 45 - "src/game/cinema.js"
Cohesion: 0.19
Nodes (23): duckMusic(), nowShowing(), seatAt(), createScore(), MOODS, N(), createFilm(), enter() (+15 more)

### Community 46 - "src/world/playground.js"
Cohesion: 0.13
Nodes (18): districtAt(), NPC_LINES, NPC_NAMES, charRange(), createNPCs(), place(), update(), SPECIAL (+10 more)

### Community 47 - "work-test.mjs"
Cohesion: 0.27
Nodes (11): act(), E(), enterPlace(), errs, inputs, kitchenBlocked(), leaveIn(), setJob() (+3 more)

### Community 48 - "src/ui/homedesign.js"
Cohesion: 0.13
Nodes (20): glowSwatch(), hitsDoor(), hitsWall(), HOME_DOORS, insideRoom(), snap(), spotFree(), WALLS (+12 more)

### Community 49 - "library-test.mjs"
Cohesion: 0.28
Nodes (10): D, E(), errs, go(), inputs, paintAll(), setTime(), toZone() (+2 more)

### Community 50 - "homes-test.mjs"
Cohesion: 0.32
Nodes (9): E(), enterPlace(), errs, inputs, leaveIn(), t0, until(), wait() (+1 more)

### Community 51 - "tools/ride-test.mjs"
Cohesion: 0.24
Nodes (7): E(), errs, info(), inputs, ride(), road(), t0

### Community 52 - "hotel-test.mjs"
Cohesion: 0.25
Nodes (16): arrived(), check(), doIt(), E(), E2(), errs, inHotel(), inputs (+8 more)

### Community 54 - "src/game/classes.js"
Cohesion: 0.15
Nodes (15): CLASS_LEN, classById, CLASSES, COURSE, JOIN_EARLY, JOIN_LATE, levelOf(), LEVELS (+7 more)

### Community 55 - "createRideFX"
Cohesion: 0.39
Nodes (8): beamTexture(), createRideFX(), engine(), puff(), tyre(), update(), rand(), softDot()

### Community 56 - "src/ui/creator.js"
Cohesion: 0.11
Nodes (18): drawDisc(), hsv2rgb(), rgb2hsv(), BLUSH_COLORS, EYE_COLORS, HAIR_CATS, HAIR_COLORS, HAIRSTYLES (+10 more)

### Community 57 - "package.json"
Cohesion: 0.12
Nodes (15): dependencies, three@^0.187.0, description, devDependencies, playwright-core@^1.66.1, vite@^8.4.4, name, private (+7 more)

### Community 58 - "class-test.mjs"
Cohesion: 0.28
Nodes (10): E(), errs, go(), inputs, paintAll(), S, setTime(), toZone() (+2 more)

### Community 59 - "createSongs"
Cohesion: 0.16
Nodes (16): chordOf(), createSongs(), bar(), lead(), sched(), voice(), degree(), MAJ (+8 more)

### Community 60 - "src/world/transit.js"
Cohesion: 0.08
Nodes (37): builder(), add(), lerpNeck(), sharedMats(), weaveNormal(), BUS_LINES, flatGeo(), gpuOnly() (+29 more)

### Community 61 - "src/ui/festplay.js"
Cohesion: 0.29
Nodes (17): SHOWS, tickets(), arena(), chip(), cups(), festWeek(), finish(), GAMES (+9 more)

### Community 62 - "src/game/premiere.js"
Cohesion: 0.14
Nodes (17): C, CASUAL_B, CASUAL_S, CASUAL_X, CODE, GOWN, hsl, INVITE_AHEAD (+9 more)

### Community 63 - "src/world/interior.js"
Cohesion: 0.05
Nodes (55): drawIcon(), EMOJI, EMOJI_RE, ICONS, ITEM_OVERRIDE, missing, p2d(), pathCache (+47 more)

### Community 64 - "src/ui/telescope.js"
Cohesion: 0.24
Nodes (16): beep(), blob(), clamp(), CONSTELLATIONS, openTelescope(), close(), draw(), next() (+8 more)

### Community 65 - "beep"
Cohesion: 0.15
Nodes (39): beep(), confetti(), noise(), BOOKS, books(), close(), flip(), box() (+31 more)

### Community 66 - "src/ui/classplay.js"
Cohesion: 0.16
Nodes (15): ING, ingEl(), ingImg(), FREQ, KEYCOL, music(), listen(), press() (+7 more)

### Community 67 - "src/game/school.js"
Cohesion: 0.12
Nodes (38): createEventMarks(), drop(), make(), refresh(), fade(), tx(), BREAK, createSchool() (+30 more)

### Community 68 - "music.js"
Cohesion: 0.18
Nodes (17): env(), HAT, hiss(), initMusic(), KICK, kick(), NOTE(), PENTA (+9 more)

### Community 69 - "src/game/filmdays.js"
Cohesion: 0.17
Nodes (15): PRICE, backdrop(), clapper(), COL, openShoot(), CREW, DIRECTOR, filmCam() (+7 more)

### Community 70 - "src/game/citydays.js"
Cohesion: 0.22
Nodes (13): CEREMONY, ceremonyName(), cornerById, cycle(), filmDay(), MADE_IDS, movies(), PREMIERE (+5 more)

### Community 71 - "storyart.js"
Cohesion: 0.16
Nodes (12): ACT, BG, cheeks(), circ(), cloud(), ell(), eyes(), rr() (+4 more)

### Community 72 - "src/world/badges.js"
Cohesion: 0.39
Nodes (7): badgeKind(), badgeTexture(), cnv(), createBadges(), refresh(), iconMarker(), shadeHex()

### Community 73 - "src/world/lightrig.js"
Cohesion: 0.39
Nodes (6): createWarmup(), soon(), all, createLightRig(), lampCount(), P

### Community 74 - "metro-test.mjs"
Cohesion: 0.20
Nodes (10): act(), e, errs, ev(), inputs, M(), R(), tops() (+2 more)

### Community 75 - "src/film/fox.js"
Cohesion: 0.33
Nodes (4): FOX, NIGHT, R(), wood()

### Community 76 - "src/main.js"
Cohesion: 0.05
Nodes (97): api, createCuller(), L(), partyMusic(), cityRule(), catchUp(), isOpen(), seasonText() (+89 more)

### Community 77 - "transport-test.mjs"
Cohesion: 0.22
Nodes (7): at(), errs, ev(), inputs, parts, R(), until()

### Community 78 - "src/ui/passport.js"
Cohesion: 0.33
Nodes (10): portraitOf(), dateOf(), day2(), landOf(), passportBook(), passportNo(), photo(), stampEl() (+2 more)

### Community 79 - "tools/online-test.mjs"
Cohesion: 0.38
Nodes (5): b, call(), guest(), tag, wait()

### Community 80 - "game/metro.js"
Cohesion: 0.40
Nodes (4): openLineMap(), stationOf(), STATIONS, T()

### Community 81 - "paint"
Cohesion: 0.80
Nodes (5): paint(), begin(), draw(), measure(), next()

### Community 82 - "pose"
Cohesion: 0.67
Nodes (3): CHEER(), CLAP(), pose()

### Community 83 - "hoods-test.mjs"
Cohesion: 0.21
Nodes (10): act(), act1(), at(), errs, ev(), inHome(), inputs, out2() (+2 more)

### Community 85 - "hangout-test.mjs"
Cohesion: 0.26
Nodes (13): door(), errs, ev(), G(), goIn(), goOut(), inputs, send() (+5 more)

### Community 91 - "src/ui/arcadeplay.js"
Cohesion: 0.18
Nodes (30): AREA, createQuality(), screen, sharpest(), claw(), hoops(), lerpTo(), M4 (+22 more)

### Community 94 - "src/game/pinphysics.js"
Cohesion: 0.12
Nodes (19): a, b, BALL_R, CGY, createPins(), hit(), kick(), step() (+11 more)

### Community 99 - "tools/cruise-test.mjs"
Cohesion: 0.33
Nodes (8): act(), enter(), errs, ev(), inputs, leave(), R(), until()

### Community 100 - "PI"
Cohesion: 0.07
Nodes (33): book(), LOAD, ODD, oddJobs(), roundsLeft(), station(), T(), WORK (+25 more)

### Community 103 - "tools/jobs-test.mjs"
Cohesion: 0.24
Nodes (7): applyBtn, E(), errs, inputs, t0, until(), wait()

### Community 104 - "three"
Cohesion: 0.09
Nodes (29): three, createEmbeds(), build(), refresh(), areaGap(), AREAS, inArea(), deferCharacters() (+21 more)

### Community 105 - "buildCharacter"
Cohesion: 0.13
Nodes (30): buildCharacter(), animate(), self, hairSlab(), hairTop(), band(), beard(), c01() (+22 more)

### Community 108 - "tools/catalog-test.mjs"
Cohesion: 0.09
Nodes (21): E(), errors, inputs, photosDone(), place(), wait(), [id, out, ...ts], few (+13 more)

### Community 111 - "tools/concert-test.mjs"
Cohesion: 0.27
Nodes (7): act(), errs, ev(), inputs, R(), show(), until()

### Community 115 - "tools/filmdays-test.mjs"
Cohesion: 0.22
Nodes (8): errs, ev(), IDS, inputs, k, look(), R(), until()

### Community 116 - "playwright-core"
Cohesion: 0.09
Nodes (16): playwright-core, errs, inputs, views, inputs, [out, ids = 'all', hour = '11', side = '0.5'], E(), errs (+8 more)

### Community 118 - "createTransit"
Cohesion: 0.12
Nodes (20): ahead(), closestS(), createTransit(), arrivals(), drawBoards(), eta(), etaBus(), obbHit() (+12 more)

### Community 121 - "src/world/creatures.js"
Cohesion: 0.11
Nodes (42): createPetFollower(), BACK, cache, fit(), FRAME, getStudio(), hand(), ME_FRAME (+34 more)

### Community 123 - "src/ui/wonders.js"
Cohesion: 0.12
Nodes (30): check(), DIAG, fromFen(), JUMP, LINE, mated(), mates(), moves() (+22 more)

### Community 126 - "createOnline"
Cohesion: 0.25
Nodes (20): createOnline(), act(), asked(), come(), connect(), dress(), drive(), go() (+12 more)

### Community 127 - "src/world/themed.js"
Cohesion: 0.17
Nodes (12): base(), buildThemed(), curb(), flat(), parapet(), rr(), SIGN_AT, slab() (+4 more)

### Community 133 - "tools/airport-test.mjs"
Cohesion: 0.32
Nodes (16): act(), at(), errs, ev(), fly(), inputs, key(), lane() (+8 more)

### Community 138 - "src/core/onetab.js"
Cohesion: 0.26
Nodes (13): asleep(), claimTab(), flag(), hear(), heard, hold(), id, say() (+5 more)

### Community 146 - "tools/fest-test.mjs"
Cohesion: 0.28
Nodes (11): at(), check(), done(), E(), errs, inputs, S(), setTime() (+3 more)

### Community 147 - "tools/seat-test.mjs"
Cohesion: 0.31
Nodes (8): errs, ev(), inputs, ok(), only, sweep(), trySeat(), wait()

### Community 151 - "tools/songs-test.mjs"
Cohesion: 0.28
Nodes (6): act(), errs, ev(), inputs, R(), until()

### Community 152 - "src/world/arcade3d.js"
Cohesion: 0.10
Nodes (32): SCREEN, SEATS, ARCADE, cabinet(), clawBox(), gameById, hex(), logo() (+24 more)

### Community 153 - "tools/late-test.mjs"
Cohesion: 0.27
Nodes (11): E(), enterPlace(), errs, inputs, late(), leaveIn(), set(), setJob() (+3 more)

### Community 155 - "src/game/nav.js"
Cohesion: 0.28
Nodes (10): cellOf(), centre(), findDirectPath(), findPath(), freeNear(), key(), lineFree(), projectToRoad() (+2 more)

### Community 157 - "src/world/mall.js"
Cohesion: 0.11
Nodes (26): menuOf(), buildMall(), brandD(), decorate(), dispose(), storeName(), ESC, LAYOUT (+18 more)

### Community 158 - "tools/cinema-test.mjs"
Cohesion: 0.33
Nodes (8): at(), errs, ev(), inputs, ok(), until(), use(), watch()

### Community 159 - "tools/desks-test.mjs"
Cohesion: 0.36
Nodes (7): GX, panel(), pos(), seen(), station(), use(), walk()

### Community 160 - "tools/home-test.mjs"
Cohesion: 0.28
Nodes (6): E(), errs, inputs, t0, until(), wait()

### Community 161 - "tools/sleep-test.mjs"
Cohesion: 0.25
Nodes (5): dark(), E(), errs, inputs, t0

### Community 165 - "tools/perf-test.mjs"
Cohesion: 0.18
Nodes (6): byId, parent, S, self, spots, total

### Community 166 - "ownTown"
Cohesion: 0.04
Nodes (27): ctx, url, i, [out = 'tools/shots', kind = 'desk'], p, E(), errs, inputs (+19 more)

### Community 172 - "toon"
Cohesion: 0.07
Nodes (43): beach(), duck(), A, ASPECT, frame(), ease(), lerp(), setKit() (+35 more)

### Community 173 - "tools/ceremony-test.mjs"
Cohesion: 0.29
Nodes (4): errs, inputs, R(), until()

### Community 174 - "tools/mall-test.mjs"
Cohesion: 0.32
Nodes (5): E(), errs, inputs, until(), wait()

### Community 175 - "tools/rooms-test.mjs"
Cohesion: 0.32
Nodes (5): E(), errs, inputs, until(), wait()

### Community 178 - "src/ui/petplay.js"
Cohesion: 0.19
Nodes (12): actor(), a, beep(), bowl(), butterfly(), clamp(), openCare(), close() (+4 more)

### Community 180 - "src/world/city.js"
Cohesion: 0.11
Nodes (30): M, S, splitInstances(), CAT_COLOR, TAXI_FARE, BLOCK_HALF, BLOCKS, BUS_STOPS (+22 more)

### Community 183 - "src/world/roomtheme.js"
Cohesion: 0.31
Nodes (10): arc(), ball(), cache, disc(), flat(), geo(), heart(), MINI (+2 more)

### Community 190 - "tools/school-test.mjs"
Cohesion: 0.32
Nodes (5): errs, ev(), look(), q, wait()

### Community 199 - "tools/arrivals-test.mjs"
Cohesion: 0.48
Nodes (5): act(), hall(), stand(), step(), travel()

## Knowledge Gaps
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `three` connect `three` to `createCeremonies`, `icon`, `src/game/regionevents.js`, `src/world/mats.js`, `src/world/character.js`, `toast`, `cast.js`, `src/world/regions/airport.js`, `hair.js`, `src/world/furniture.js`, `P`, `buildCity`, `three`, `createWork`, `src/game/player.js`, `src/world/arcade3d.js`, `src/world/foods3d.js`, `st`, `src/game/nav.js`, `src/game/cruise.js`, `src/world/mall.js`, `randomLook`, `createWaterFX`, `src/game/moments.js`, `src/game/residents.js`, `src/ui/bowlplay.js`, `CY`, `src/game/mayor.js`, `src/world/flightview.js`, `src/core/state.js`, `randomLook`, `toon`, `src/game/cinema.js`, `drivePath`, `src/world/playground.js`, `src/ui/homedesign.js`, `src/ui/petplay.js`, `src/world/city.js`, `src/game/classes.js`, `createRideFX`, `src/world/roomtheme.js`, `package.json`, `src/world/transit.js`, `src/game/premiere.js`, `src/world/interior.js`, `src/game/school.js`, `src/game/filmdays.js`, `src/world/badges.js`, `src/world/lightrig.js`, `src/film/fox.js`, `src/main.js`, `src/ui/arcadeplay.js`, `src/game/pinphysics.js`, `PI`, `buildCharacter`, `src/world/creatures.js`, `src/ui/wonders.js`, `src/world/themed.js`?**
  _High betweenness centrality (0.304) - this node is a cross-community bridge._
- **Should `LocalAdapter` be split into smaller, more focused modules?**
  _Cohesion score 0.09158186864014801 - nodes in this community are weakly interconnected._
- **Why does `playwright-core` connect `playwright-core` to `tools/airport-test.mjs`, `tools/fest-test.mjs`, `tools/seat-test.mjs`, `camera-test.mjs`, `tools/songs-test.mjs`, `tools/_boot.mjs`, `tools/late-test.mjs`, `care-test.mjs`, `tools/cinema-test.mjs`, `tools/home-test.mjs`, `tools/sleep-test.mjs`, `ownTown`, `tools/ceremony-test.mjs`, `tools/mall-test.mjs`, `tools/rooms-test.mjs`, `work-test.mjs`, `library-test.mjs`, `homes-test.mjs`, `tools/ride-test.mjs`, `hotel-test.mjs`, `package.json`, `class-test.mjs`, `tools/school-test.mjs`, `metro-test.mjs`, `transport-test.mjs`, `hoods-test.mjs`, `hangout-test.mjs`, `tools/cruise-test.mjs`, `tools/jobs-test.mjs`, `tools/catalog-test.mjs`, `tools/concert-test.mjs`, `tools/filmdays-test.mjs`?**
  _High betweenness centrality (0.274) - this node is a cross-community bridge._
- **Should `icon` be split into smaller, more focused modules?**
  _Cohesion score 0.0745814307458143 - nodes in this community are weakly interconnected._
- **Why does `L()` connect `src/main.js` to `createCeremonies`, `classes.js`, `icon`, `createHangout`, `src/game/regionevents.js`, `src/world/mats.js`, `src/core/onetab.js`, `toast`, `src/world/regions/airport.js`, `createCamView`, `h`, `buildCity`, `three`, `createWork`, `src/world/arcade3d.js`, `st`, `src/game/cruise.js`, `src/world/mall.js`, `randomLook`, `src/ui/jobs.js`, `src/game/moments.js`, `src/game/residents.js`, `src/ui/bowlplay.js`, `tone`, `createFilmDays`, `CY`, `src/game/mayor.js`, `src/core/state.js`, `randomLook`, `toon`, `src/game/cinema.js`, `drivePath`, `src/ui/homedesign.js`, `src/ui/petplay.js`, `src/world/city.js`, `src/game/classes.js`, `src/ui/creator.js`, `src/world/transit.js`, `src/ui/festplay.js`, `src/game/premiere.js`, `src/world/interior.js`, `src/ui/telescope.js`, `beep`, `src/ui/classplay.js`, `src/game/school.js`, `src/game/filmdays.js`, `src/world/badges.js`, `src/ui/passport.js`, `game/metro.js`, `paint`, `openStage`, `src/ui/arcadeplay.js`, `PI`, `three`, `createTransit`, `src/ui/wonders.js`, `createOnline`?**
  _High betweenness centrality (0.119) - this node is a cross-community bridge._
- **Should `src/game/regionevents.js` be split into smaller, more focused modules?**
  _Cohesion score 0.056261343012704176 - nodes in this community are weakly interconnected._
- **Should `pages.yml` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._