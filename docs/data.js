'use strict';
// ゲームの数字と言葉はここにまとめる（ブラウザと node のテストの両方で読む）
(function (root) {
const TITLE = 'リトルヘックス', SUB = 'LITTLE HEXES', /* 2026-12-27 春さんの決めた正式タイトル（保存データの鍵・リポジトリ名・URLは前のまま） */ VERSION = '0.37.3';
// ASSET_REVISIONS_BEGIN
const ASSET_REVISIONS = {"ar_abyss_core":"7ed419f5c7","ar_backw":"8bd8d7fcd7","ar_bag":"7fc455b822","ar_bells":"729b498793","ar_bombbag":"f13b50d00b","ar_book":"55ecfb42f4","ar_boots":"1942f580e4","ar_clock":"f5c95a2614","ar_coin":"e283fb1674","ar_copybox":"c7862859a6","ar_drum":"62f1831880","ar_egg":"0e08ec4c88","ar_fang":"6a6f2e5b69","ar_first":"91eda339e2","ar_forbid":"df9f323479","ar_fuse":"5d8ba8b9da","ar_gear":"aee959b33f","ar_glass":"08400454b6","ar_heart":"d204426b62","ar_hmark":"9c3d2055c0","ar_iron":"5fafc7f8c8","ar_journal":"d0afbce583","ar_keg":"0342028682","ar_key":"ef9e2be61e","ar_moon":"42062555f1","ar_moon2":"a72f9101cb","ar_mshield":"69d6f16a1c","ar_neck":"e059687017","ar_orb":"dbc71909ae","ar_pot":"11771a81ca","ar_pouch":"3c817cc499","ar_powder":"58d45e4e26","ar_purse":"f635e6d25d","ar_ribbon":"ae99439933","ar_rift_prism":"6e6221146c","ar_scythe":"317a630263","ar_shard":"ccf2cfcc3f","ar_shield":"328fd35b14","ar_shrap":"1cd805a68e","ar_spike":"9f4817a7ec","ar_spring":"02cb315493","ar_ticket":"6b3b37508e","ar_tmap":"0706044878","ar_tree":"5b16a75420","ar_tseed":"5e6a3590c3","ar_twin":"4e4d8d0a32","ar_whet":"7b2413bbdb","attendant_cave":"2873ab2bb2","attendant_desert":"47dd73dcaf","attendant_forest":"0374814192","attendant_glacier":"84049556b9","attendant_mirror":"62d8788a5f","attendant_overworld":"8654820b1d","attendant_ruins":"fabad13388","attendant_space":"62e5a8ca23","attendant_volcano":"82fed66e89","b_accel":"c115346f9f","b_aura":"7600a7735b","b_barrier":"a66e658a98","b_blade":"c86166e4bf","b_bolt":"e3f8953559","b_bomb":"f56970fcd5","b_bubble":"0d7c9a420a","b_bug":"8525edccdb","b_chain":"0c236a80c0","b_clock":"43162fc4ca","b_comet":"9d2e3c0ef2","b_deflect":"0b7f9a1ca5","b_echo":"6679ee68f1","b_egg":"96b2c48ef5","b_fire":"952b22eadb","b_grav":"71fa135e7e","b_ice":"e6ba8597b2","b_laser":"fe0f275532","b_meteor":"af981ff927","b_mirror":"57f5b98cbf","b_moon":"20351ed4bd","b_pierce":"3011f4867f","b_poison":"93bbac59b4","b_quake":"ead77da702","b_rainbow":"a2644c5fce","b_rang":"017bc31ec0","b_resonance":"ddb30278aa","b_sat":"5fed20760f","b_seal":"1f839065f5","b_seed":"47390ebcb0","b_split":"e7a54391e8","b_star":"95bea50499","b_thunder":"c7062e333b","b_tornado":"679d5050f5","b_vamp":"a5ac7e337e","b_virus":"6fda6ff2c8","b_water":"3792a7381b","b_wave":"38aa807368","b_wind":"73f17035d8","bo_barrier":"f28e6576af","bo_firework":"5802186ef0","bo_flower":"c7ef3b4369","bo_hole":"b9e8ecae50","bo_ice":"2c00a31cc5","bo_meteor":"3f9d5968ec","bo_meteor_legend":"bf837176a9","bo_poison":"a843f42b71","bo_rainbow_flash":"1006d18841","bo_root":"4187b64c16","bo_sand":"fcb1d1364e","bo_seal":"c4ebcad2dc","bo_starf":"9c4690f27f","bo_stitch":"5ef296491a","bo_thunder":"608b2e8cf2","boss_cave_0":"0a2cd9b6f4","boss_cave_1":"f4bc23d87f","boss_cave_1_1":"f3590a7b6c","boss_cave_2_0":"cca200e6e9","boss_cave_2_1":"99adc17396","boss_cave_3_1":"7ed4476bcd","boss_desert_0":"fc79d97ada","boss_desert_1":"08e3fcd8da","boss_desert_1_0":"4d6fb2b826","boss_desert_1_1":"d0e7c2e1ac","boss_desert_2_1":"224726043a","boss_desert_3_1":"a3324cd4db","boss_forest_0":"200a9f635b","boss_forest_1":"83d3e5e886","boss_forest_1_1":"39035c798c","boss_forest_2_0":"514b3cda25","boss_forest_2_1":"d16490ca3c","boss_forest_3_0":"6423f9b501","boss_forest_3_1":"dd3548b11d","boss_glacier_0":"b1ecb1a190","boss_glacier_1":"2d7db4e627","boss_glacier_1_1":"6e21032bd4","boss_glacier_2_1":"6f817d28bb","boss_glacier_3_0":"f0f515e92e","boss_glacier_3_1":"0ee4e5e477","boss_mirror_0":"3cac42d232","boss_mirror_1_0":"a281bfc038","boss_mirror_1_1":"73695ccddb","boss_mirror_2_0":"bc9c54da2a","boss_mirror_2_1":"e86e8f26e0","boss_overworld_1_0":"2b6b3ada5f","boss_overworld_1_1":"efb6f27ed6","boss_overworld_2_0":"48310fb877","boss_overworld_2_1":"003dd47b90","boss_overworld_3_0":"a355a54f3e","boss_overworld_3_1":"4b305b1520","boss_overworld_4_mentor":"eb5b5dcbb5","boss_overworld_4_mentor_face":"143ca4a854","boss_overworld_4_mentor_guard":"7b3038f5bb","boss_overworld_4_mentor_home":"e91424bb9a","boss_overworld_4_mentor_home_life":"54978aadba","boss_overworld_4_mentor_memory":"333790ff2a","boss_overworld_4_mentor_past":"5bd6177a3d","boss_overworld_4_mentor_phase2":"7ffacae782","boss_overworld_4_threat":"4ddf01ad17","boss_overworld_4_threat_arena":"ad8b471b58","boss_ruins_1_0":"4f8a1769f1","boss_ruins_1_1":"e1a6383069","boss_ruins_2_0":"23571971cf","boss_ruins_2_1":"e196303182","boss_ruins_3_0":"d2889f5dbc","boss_ruins_3_1":"0f6272f579","boss_space_0":"7d43991b8d","boss_space_1":"e187084669","boss_space_1_1":"1a4f93cd4f","boss_space_2_0":"e5accdfaf9","boss_space_2_1":"1413a4035f","boss_space_3_1":"67542ac171","boss_volcano_0":"818a3ebece","boss_volcano_1":"2ec3f24e51","boss_volcano_1_1":"b67ce11498","boss_volcano_2_0":"3264a05656","boss_volcano_2_1":"c702dccb7f","boss_volcano_3_1":"a8cb2d6e94","bt_back":"583dcd7002","bt_close":"5919312955","bt_gear":"3cb8d82a1e","bt_home":"7679fbe893","bt_pause":"7b86184277","bt_play":"08bc3ce988","bt_roll":"dfb4ba2d19","bt_sound":"47907fdea2","bt_star":"840588bccc","c_mirror_sacred":"91e1adabd5","c_pair_leap":"5cbb4ddd22","c_pair_lift":"46d04f0d19","c_pair_wait":"d188b2dfaf","c_trio_leap":"a9d80c24c7","c_trio_lift":"45a4eaeaa9","c_trio_wait":"a15f40881d","card_cave":"6a8b273199","card_desert":"8a86f761ca","card_forest":"8bf88c7e4a","card_glacier":"7b91c35195","card_mirror":"e112a2ecde","card_overworld":"fd2d6f6704","card_ruins":"ba6b6cb9ad","card_space":"45f8032e40","card_volcano":"1ce0fef152","cave_brk":"174bd7db4b","cave_floor":"5ceb70d3d5","cave_wall":"9bc295ed2c","clear_vfx_burst_0":"569699ad7f","clear_vfx_burst_1":"b63d6d2eb2","clear_vfx_burst_2":"556a7f6bd7","clear_vfx_burst_3":"b9a17a1a21","clear_vfx_burst_sheet":"9d88dce7d1","clear_vfx_coin":"8341c6fe5a","clear_vfx_gem":"c281c8c2f5","clear_vfx_petals":"11e7f4555d","clear_vfx_star":"e77ab6c252","clear_vfx_streamer":"a3a764260c","clear_vfx_trophy_burst":"3412b9f407","cu_blood":"f9e42754a2","cu_chain":"df01eedfc6","cu_crown":"bc5c32f600","cu_eye":"b65ca431ed","cu_flame":"83867dbbf4","cu_heart":"ce9a0203f2","cu_mirror":"fc1b267b1b","cu_star":"df347906b3","curse_echo":"5cdbaf6d73","curse_frenzy":"417db8cd12","curse_ghost":"5a1bcd3cc7","curse_greed":"7af569be66","curse_hunger":"3c9abf845c","curse_hunted":"91c25715ef","curse_lamp":"8bc20a6941","curse_mask":"4f6fdf8582","curse_night":"a2a8fa26c2","curse_oath":"fc01902878","curse_sand":"2035d76cee","curse_shackle":"19abed99b5","curse_swarm":"72dd86fff4","curse_thorn":"ea0ae1a519","curse_wrath":"83b62d112a","desert_brk":"ca7826000b","desert_floor":"27bb3ed5f4","desert_wall":"2553fc58e7","eb_cave":"abf75589b9","eb_desert":"d422e6905b","eb_forest":"378a4463e5","eb_glacier":"17ca9a6a2c","eb_mirror":"8aef84c0ce","eb_overworld":"ec6f613506","eb_ruins":"3046ae8772","eb_space":"f8aabf3d9f","eb_volcano":"607f96a3df","el_bomber":"220aef5d2f","el_cave_bats":"54f74211fa","el_cave_lizard":"4ad9a96b02","el_cave_mimic":"3c709b6e91","el_cave_slime":"533716e8bf","el_desert_cactus":"181e28d471","el_desert_mummy":"2b3eff6b8f","el_desert_scorpion":"f85e5aee41","el_desert_worm":"11d1efc45c","el_forest_boar":"ea01a05576","el_forest_flower":"00a7cacb5c","el_forest_imp":"033bf035b3","el_forest_treant":"0165250608","el_gear":"3438efeac6","el_glacier_fairy":"06f05d57ef","el_glacier_golem":"078e1c8dba","el_glacier_wolf":"731e701055","el_glacier_yeti":"2c15d401ba","el_hammer":"02497f8c2b","el_knight":"d1b18f00ba","el_l2_bell":"4262a3de88","el_l2_candlebird":"a6b812d5b3","el_l2_compass":"00bdeef87e","el_l2_jarserpent":"4577fccd37","el_l2_lantern":"1d87048194","el_l2_mask":"b9dc874e7a","el_l2_spindle":"e1b649d589","el_l2_waxcrab":"5eb512bb3c","el_l3_chainbeast":"2c10bfba19","el_l3_chapel":"f4e10bfee4","el_l3_door":"9a201e6870","el_l3_exile":"42bab502b2","el_l3_hands":"0ae578433f","el_l3_hourglass":"0542a3ef5c","el_l3_nighthunter":"5e2846e4a9","el_l3_organ":"1d9af6eac7","el_l3_raven":"d38b176a56","el_l3_sphere":"34c87c2b63","el_l3_storykeeper":"f3c28e1da4","el_l3_towerknight":"983e8cfa67","el_mirror":"a715ca5228","el_mirror_clown":"088722a5d3","el_mirror_fairy":"447735a0c2","el_mirror_hand":"1c67010808","el_mirror_shadow":"10835c921c","el_overworld_fate":"38e81461fa","el_overworld_membrane":"ac0a0ec315","el_overworld_organism":"f29ba214da","el_overworld_palimpsest":"873945f36a","el_overworld_paradox":"ed91d86402","el_overworld_refraction":"09a36ab3dc","el_puppet":"67d4a16c68","el_rare_eyemage":"ec3e4f4904","el_rare_eyemage_big":"3eedfb356d","el_rare_eyemage_body":"131c609687","el_rare_eyemage_cast":"afd2604ee2","el_rare_eyemage_down":"2c6657d60c","el_rare_eyemage_eye_sheet":"00e2d5845c","el_rare_maskbook":"e5c16b719e","el_rare_maskbook_big":"e0a46b21f4","el_rare_maskbook_body":"71f8aa272f","el_rare_maskbook_book_sheet":"0030a86284","el_rare_maskbook_cast":"878922c591","el_rare_maskbook_down":"88ae3f2599","el_rift_choir":"7353f031ca","el_rift_cinder":"9d15cbfd7a","el_rift_dune":"5ef8031280","el_rift_frost":"255e02f4c5","el_rift_furnace":"5b161136bf","el_rift_jester":"2e0436e26e","el_rift_knot":"5385c9683b","el_rift_lens":"0dafcafdc1","el_rift_mass":"de10df845c","el_rift_molt":"36d96f68ab","el_rift_orbit":"2e91ae1553","el_rift_reverse":"7a8b84943a","el_rift_root":"07c5580fa7","el_rift_stitch":"d38f97f6be","el_rift_tail":"ed2ab9adef","el_rift_tide":"75ec1075f1","el_rift_vault":"677d06732b","el_rift_wolf":"6925a5b011","el_rift_wrap":"8219a82816","el_ruins_crab":"7d931c1953","el_ruins_eel":"a5c488ebda","el_ruins_reactor":"d21a51b650","el_ruins_wreckbeast":"17e912a1b5","el_seer":"49d22f6ad8","el_shade":"20797c8224","el_space_alien":"35099170d6","el_space_beast":"d3b14e7237","el_space_golem":"79edbb0235","el_space_jelly":"f6d24afd2d","el_volcano_hound":"d33957226e","el_volcano_imp":"a89a8ac1bc","el_volcano_salamander":"3bd385c5fc","el_volcano_slime":"6da9ed0e7a","en_cave_bats":"89af0ed909","en_cave_blindmonk":"b0a5804553","en_cave_bonelamp":"a271ba7884","en_cave_chainminer":"869a4bd7f9","en_cave_cryingstone":"03c94a50c5","en_cave_crystalwisp":"3aaafe9283","en_cave_darkcrystal":"49fdf4bd2e","en_cave_deepeye":"c2000bab35","en_cave_dripcaller":"04bdcdb9c8","en_cave_echobat":"f572ffd143","en_cave_gemapprentice":"e33ad37c27","en_cave_gemspitter":"1e4dd5804e","en_cave_glowworm":"adcf4b0808","en_cave_lanternmole":"fdb8ede3a7","en_cave_lizard":"d647fc6a54","en_cave_mimic":"eab6ed3188","en_cave_mushkeeper":"dd6035e7a0","en_cave_oreeater":"21a9902af3","en_cave_rush":"b58f4a49e8","en_cave_shardwraith":"ac118db2d4","en_cave_shot":"7512175df4","en_cave_slime":"837435f40c","en_cave_stalaguard":"c94293b20e","en_cave_tunnelmaw":"38c0406885","en_desert_ashjackal":"42971dc21c","en_desert_beetleroller":"e174709415","en_desert_brickgolem":"cd7515531d","en_desert_cactus":"680f417e29","en_desert_cursedpriest":"89f2999360","en_desert_dunehopper":"4a41d3ac08","en_desert_gravedigger":"4a5f2ecb57","en_desert_hourglassman":"a07df76d53","en_desert_jarmage":"9d9ab7d3df","en_desert_mirageimp":"82c8723877","en_desert_mummy":"8e66e1bc09","en_desert_oasisfrog":"5e6f4f5939","en_desert_rush":"c4506c1bf0","en_desert_saltstatue":"590f180616","en_desert_sandscribe":"7d1111125f","en_desert_sandshark":"1a347d7f80","en_desert_scorpion":"f3409f5398","en_desert_shot":"9c45e688f9","en_desert_sunkenking":"cb919068ae","en_desert_sunwisp":"15c3fc5ca1","en_desert_thornlizard":"3f3e20ed00","en_desert_tombscarab":"72dae5684b","en_desert_worm":"49ac09affd","en_desert_wrapwitch":"4eebcc5351","en_forest_acornguard":"690906dbd8","en_forest_ashmoth":"43a1d3d88c","en_forest_barkwitch":"4185585e96","en_forest_boar":"a328906f7a","en_forest_eyefruit":"f63c04be47","en_forest_flower":"40ad3e04ef","en_forest_hollowknight":"7bea6e4d23","en_forest_honeybee":"ded667c449","en_forest_imp":"3ed6f3143c","en_forest_leafling":"793dacd51f","en_forest_maskdeer":"f24328bf56","en_forest_mossling":"b0fa0fb286","en_forest_mosstortoise":"de3c397445","en_forest_oldwarden":"c44fa0a89d","en_forest_pollenpipe":"789b584fb2","en_forest_rootcrawler":"6d61e240a5","en_forest_rotgiant":"c92b46c42a","en_forest_rush":"9c0793078d","en_forest_sapslug":"b593c461b9","en_forest_shot":"e40b1a1411","en_forest_shroomdancer":"a2e531425a","en_forest_sporer":"244abd4112","en_forest_treant":"c4c975beab","en_forest_vinesprite":"e4b7543db8","en_glacier_aurorafish":"403a1924a9","en_glacier_avalanche":"2e31dd047c","en_glacier_fairy":"872d55a929","en_glacier_flakewisp":"f8c0a3b6a8","en_glacier_frostbomb":"f237fb5c0d","en_glacier_frostowl":"55b9039e42","en_glacier_frostscribe":"3c181a5516","en_glacier_frozenbride":"d0e86d1e00","en_glacier_golem":"bf53304d90","en_glacier_hotspring":"82140dcda2","en_glacier_icebuilder":"927bdd0aa8","en_glacier_icecoffin":"4a50523af9","en_glacier_icelancer":"7551f4bc8a","en_glacier_iceseal":"0cbeeda507","en_glacier_mournbell":"645bbc20aa","en_glacier_paleyeti":"69304bc6cf","en_glacier_pengmage":"1a5b30c2b0","en_glacier_rush":"0468f7c4e8","en_glacier_shiverghost":"1f018156c0","en_glacier_shot":"788fb27fe3","en_glacier_snowmole":"390d9afb93","en_glacier_snowtosser":"647ac6102f","en_glacier_wolf":"cdfe91580d","en_glacier_yeti":"f30c02b423","en_mirror_brokenbride":"ed45b4a42c","en_mirror_clown":"17957c95b1","en_mirror_crackedking":"2b7bc594f1","en_mirror_echoqueen":"27960283bd","en_mirror_faceless":"33f3790269","en_mirror_fairy":"773bae2ef8","en_mirror_glassbomb":"0b397bfb0c","en_mirror_glassscribe":"20406babea","en_mirror_glasssmith":"31800b186d","en_mirror_hand":"3199c38e59","en_mirror_kaleido":"b1b3700c79","en_mirror_lenseye":"39a62efc42","en_mirror_lightthief":"0d8e4d60a8","en_mirror_mirrorlancer":"7ff924acec","en_mirror_polisher":"43af8c6751","en_mirror_prismcaller":"d4b50239ab","en_mirror_prismgod":"6203ec573b","en_mirror_reflectkid":"56c852b0bf","en_mirror_rush":"6ab0372ec7","en_mirror_shadow":"b2d00d7235","en_mirror_shadowtwin":"43157deb8c","en_mirror_shardwisp":"44d6e20c08","en_mirror_shot":"4b5fa84f1a","en_mirror_twinmask":"e2f506a473","en_overworld_aliencaptain":"7a61e4677c","en_overworld_atlas":"a0d8111aa3","en_overworld_batcount":"13e9f3510b","en_overworld_blackhole":"6b412803d7","en_overworld_blinddragon":"e216f4afbd","en_overworld_bloom":"324fafc7a6","en_overworld_causality":"7ca9ba1c10","en_overworld_chimera":"5784d319c3","en_overworld_chronoskin":"c9a1063354","en_overworld_echo":"a7215cc948","en_overworld_entropy":"fb2da63d7e","en_overworld_forestdevil":"84b2c2e656","en_overworld_glassmoss":"3154aa391d","en_overworld_hornedking":"d08951c210","en_overworld_icedragon":"d7bd029c05","en_overworld_impchief":"dff5752770","en_overworld_mummyguard":"76284cdf1d","en_overworld_narcissus":"5680713df1","en_overworld_oubliette":"4723c14548","en_overworld_ouroboros":"d5185f8a69","en_overworld_owlking":"c23e4e5d1f","en_overworld_pharaoh":"f98da30718","en_overworld_rush":"c41daba3ae","en_overworld_shell":"4232a41112","en_overworld_shot":"a28382c7b2","en_overworld_yetielder":"ddfdb6e2bf","en_rift_cave_crystalwisp":"53a12346cf","en_rift_cave_lanternmole":"cfa6a936a4","en_rift_desert_dunehopper":"f0d464467b","en_rift_desert_jarmage":"e91a6a65fe","en_rift_forest_boar":"98cb6f71f5","en_rift_forest_honeybee":"033208a0e6","en_rift_glacier_aurorafish":"71bddfde6c","en_rift_glacier_icebuilder":"f39dd2254a","en_rift_mirror_glasssmith":"0679844646","en_rift_mirror_reflectkid":"c0a45d5cc8","en_rift_space_nebulaslug":"11be96ec2f","en_rift_space_robotmedic":"c86a358adf","en_rift_volcano_lavaeel":"6d15257508","en_rift_volcano_smokebird":"73b6289053","en_ruins_abyssdiver":"2504475f41","en_ruins_cablefish":"728b9b53d5","en_ruins_coralbot":"cf3f944a8b","en_ruins_corewisp":"913f39cc5d","en_ruins_crab":"7b05a08850","en_ruins_diver":"660d30760c","en_ruins_drownedmage":"c41e17b0fc","en_ruins_eel":"d93afb4fc2","en_ruins_gearwarden":"d9b8d22786","en_ruins_lanternfish":"097bb8551b","en_ruins_medusa":"a363bb6a51","en_ruins_pipeworm":"122795763e","en_ruins_pressurebot":"19a4821b66","en_ruins_reactor":"9d41783902","en_ruins_rupturedeye":"b9f710e4c2","en_ruins_rupturedeye_snap":"fa1a5deebc","en_ruins_rush":"dd6c6abb05","en_ruins_rustpriest":"dd7dd3cb17","en_ruins_shellengine":"14187e3da8","en_ruins_shot":"7002f9a98d","en_ruins_siren":"a7fe1409c3","en_ruins_tramghost":"b99606816e","en_ruins_valveimp":"ba508248f7","en_ruins_walkingtank":"fc0aeb1614","en_ruins_wreckbeast":"dd5e216fd0","en_space_alien":"00ad2cd987","en_space_asteroid":"589b111c4a","en_space_beast":"bf1090bfea","en_space_blackstar":"3109430d50","en_space_cometcaller":"75941a756a","en_space_darkcomet":"6f37954a97","en_space_eyecluster":"0ccf6ecde4","en_space_golem":"f8ae5603b0","en_space_gravitycube":"66751cd839","en_space_jelly":"61acb56b6f","en_space_moonhopper":"2968737128","en_space_nebulaslug":"d734c1542d","en_space_orbitking":"6cef7e1918","en_space_quasar":"6ff9116dd8","en_space_robotmedic":"398bf8f742","en_space_rush":"5908d1dc47","en_space_satellite":"bf0c0dc5b5","en_space_shot":"15b7dbc9a2","en_space_silentastronaut":"6069b03d64","en_space_starscribe":"3f29be660a","en_space_starshepherd":"5555490384","en_space_ufo":"42b0cd1d2e","en_space_voidpriest":"78db13c3ca","en_space_warpimp":"f05e784aa0","en_volcano_ashmole":"835e0a5f2a","en_volcano_ashpriest":"5f2b1a4db0","en_volcano_brimstone":"adabcd0295","en_volcano_burnedmonk":"598cf19860","en_volcano_chainedbeast":"16171d89c0","en_volcano_cinderqueen":"df01b61334","en_volcano_coalkid":"efe52091e3","en_volcano_emberscribe":"52f49a8744","en_volcano_fireant":"e913dcabc0","en_volcano_flamewisp":"e9330efe7d","en_volcano_forgeimp":"d0f0b49132","en_volcano_hellwatcher":"9193b9c6a9","en_volcano_hound":"5755278f3d","en_volcano_imp":"401f15d856","en_volcano_lavaeel":"e0033cb0c7","en_volcano_magmaheart":"7ec2fbe9ef","en_volcano_magmatoss":"894c066695","en_volcano_obsidianknight":"6adab4e9e6","en_volcano_pumicehealer":"7f9f5b4871","en_volcano_rush":"10a068b13d","en_volcano_salamander":"7c79dd89b1","en_volcano_shot":"64194d36a3","en_volcano_slime":"9fdddb06a7","en_volcano_smokebird":"f21800a852","evo_0":"1c81b179d0","evo_1":"a5b98af431","evo_10":"94fc67593b","evo_100":"6d3ae3dc8a","evo_101":"03f456bde2","evo_102":"df3533d0df","evo_103":"64d4057b3c","evo_104":"3f19268267","evo_105":"53daf609da","evo_106":"f383f65336","evo_107":"59c5bafc22","evo_108":"3cfb7d1a97","evo_109":"d7dfa7e55c","evo_11":"c03c81d33e","evo_110":"da271e07bd","evo_111":"0b275f7c8d","evo_112":"b6ffd3a491","evo_113":"a3a5fcc26e","evo_114":"7e5f5783ab","evo_115":"4e591e2778","evo_116":"9e146c25d9","evo_117":"6b5fe6048f","evo_118":"4e711020ea","evo_119":"de31680425","evo_12":"343db2a24b","evo_120":"13950fd781","evo_13":"0bcffc45c6","evo_14":"227d4d4d3c","evo_15":"22dfc23fb1","evo_16":"172838da42","evo_17":"20c787bf0d","evo_18":"34380f4fa7","evo_19":"61c017c7d0","evo_2":"08e218eb2f","evo_20":"67ac45c049","evo_21":"324a20a732","evo_22":"ae68ac0b2f","evo_23":"3dc41c8754","evo_24":"e8bef8648d","evo_25":"f663b71322","evo_26":"6a91959144","evo_27":"b1c21db8e3","evo_28":"1efe13e8af","evo_29":"251b76cc94","evo_3":"bcf0383d3d","evo_30":"112ae07999","evo_31":"92748b7fe8","evo_32":"92a96de83a","evo_33":"51a7ca1964","evo_34":"8cb8da888d","evo_35":"1b3bc4787b","evo_36":"8dc50544fa","evo_37":"3f9876b818","evo_38":"c15e8dad48","evo_39":"1c32a38517","evo_4":"010c115233","evo_40":"4bf5711a14","evo_41":"459e6a12a4","evo_42":"b2edbe74f8","evo_43":"1c1edd5ca2","evo_44":"891389a34b","evo_45":"6553b9880f","evo_46":"37f4fee194","evo_47":"b7c936f3dc","evo_48":"3383669a0e","evo_49":"c28c859c58","evo_5":"fbabba9ecd","evo_50":"9348661ca9","evo_51":"1a2772b3bb","evo_52":"ea5e88bb62","evo_53":"8eac12fffb","evo_54":"04549ea8b9","evo_55":"3d74bf4882","evo_56":"86a3d96750","evo_57":"7d37fee694","evo_58":"bf1e927ebb","evo_59":"dc31818b99","evo_6":"7826aaa7ed","evo_60":"36c89f945e","evo_61":"7ee45c472c","evo_62":"ca3d6c803f","evo_63":"be9c93852f","evo_64":"7138902b44","evo_65":"c64fb19537","evo_66":"25a8b63365","evo_67":"2405c76cb9","evo_68":"c283e6b41b","evo_69":"8106f867ae","evo_7":"2a3fc18246","evo_70":"ae71abe64f","evo_71":"620eff86ec","evo_72":"71c0a2d08a","evo_73":"834ce36c67","evo_74":"ec4b89aaac","evo_75":"a56673dd7c","evo_76":"643f259fa8","evo_77":"f0558b2abb","evo_78":"e330025f91","evo_79":"38f5de38c3","evo_8":"00ad6ecbf6","evo_80":"18c533ab15","evo_81":"a87f14381f","evo_82":"f902541f76","evo_83":"25da261ca3","evo_84":"4a82131ac6","evo_85":"c4b611f0db","evo_86":"4f249c0fd4","evo_87":"4b2911a69c","evo_88":"218e542ad3","evo_89":"519638357a","evo_9":"1893004bc7","evo_90":"ae1afe7564","evo_91":"adb800f7d9","evo_92":"adc99be62f","evo_93":"96d803f7cb","evo_94":"e44bd8243d","evo_95":"1b209264eb","evo_96":"13d80503f4","evo_97":"5677bef9b1","evo_98":"18012cfaf9","evo_99":"27817f4451","evoform_aura_2":"5acaeeabef","evoform_aura_3":"84ecf6cd6e","evoform_blade_2":"cee6f6525e","evoform_blade_3":"9818e33d51","evoform_bolt_2":"78acb1de88","evoform_bolt_3":"37ac6cca8d","evoform_chain_2":"1c6f2282f3","evoform_chain_3":"9f83b0b8b3","evoform_egg_2":"c50fc8b119","evoform_egg_3":"69a890b6c0","evoform_laser_2":"8be96c0e1b","evoform_laser_3":"cec08dcc32","evoform_quake_2":"bb673f965d","evoform_quake_3":"2dedee5d43","evoform_sat_2":"fe640f768b","evoform_sat_3":"d49a1b2ad8","evoform_tornado_2":"f3a7664081","evoform_tornado_3":"6723df318a","evoform_virus_2":"51a8ba8e48","evoform_virus_3":"ce36ee50d9","evoform_wave_2":"10390046df","evoform_wave_3":"bd317c97f1","f_bomb_fire":"5ee5f2f069","f_bomb_ice":"666b23a2b2","f_bomb_moon":"165fbf3fde","f_bomb_pierce":"e8389ac797","f_bomb_poison":"38b8629865","f_bomb_rainbow":"e81f04a0c4","f_bomb_split":"408c13f38a","f_bomb_star":"446834b99e","f_bomb_thunder":"e94922afce","f_fire_bomb":"0c0404b20c","f_fire_ice":"2e741b9804","f_fire_moon":"a1020b64b3","f_fire_pierce":"24b14b79bb","f_fire_poison":"185989105e","f_fire_rainbow":"0a945601f7","f_fire_split":"99911d668f","f_fire_star":"306cd850d6","f_fire_thunder":"c3bfd0e6df","f_ice_bomb":"da413a38e4","f_ice_fire":"b9ca97e445","f_ice_moon":"22b887c9e1","f_ice_pierce":"d57e784ade","f_ice_poison":"b4d4371f81","f_ice_rainbow":"6ab32b7035","f_ice_split":"a135f3e8a3","f_ice_star":"240bb078c3","f_ice_thunder":"de6e1605a3","f_moon_bomb":"ad442d1b85","f_moon_fire":"c89fcb13f4","f_moon_ice":"0792c65d06","f_moon_pierce":"8748082e56","f_moon_poison":"5d998348f0","f_moon_rainbow":"250ff633dc","f_moon_split":"a7b3b53178","f_moon_star":"fdc8e63bb9","f_moon_thunder":"9af318a8a1","f_pierce_bomb":"42d4839d9a","f_pierce_fire":"7035dce7ae","f_pierce_ice":"72e78d3813","f_pierce_moon":"589d008e95","f_pierce_poison":"5d33ae115e","f_pierce_rainbow":"2e6d8ab483","f_pierce_split":"e617173184","f_pierce_star":"80567f33d5","f_pierce_thunder":"89e4cab339","f_poison_bomb":"35d17df7af","f_poison_fire":"94af85bbff","f_poison_ice":"d7cc36d2e3","f_poison_moon":"6108868efb","f_poison_pierce":"826a480cf1","f_poison_rainbow":"4ce527c5e7","f_poison_split":"800e3d8e35","f_poison_star":"086850268a","f_poison_thunder":"40e9f78dd4","f_rainbow_bomb":"03584472c8","f_rainbow_fire":"3f66d92946","f_rainbow_ice":"f2967e547a","f_rainbow_moon":"41e0a24868","f_rainbow_pierce":"e7d8744bff","f_rainbow_poison":"a61fc1d9c1","f_rainbow_split":"a7d147609e","f_rainbow_star":"f5d3accd65","f_rainbow_thunder":"e9976b1e8b","f_split_bomb":"8b0382450b","f_split_fire":"987fcd1a7a","f_split_ice":"43011d7ba3","f_split_moon":"8c2862abdc","f_split_pierce":"4733d9f0b5","f_split_poison":"ab857c5d42","f_split_rainbow":"a89e16157c","f_split_star":"93bf9c9078","f_split_thunder":"c508c2e096","f_star_bomb":"85dfcef3af","f_star_fire":"dae5b5a194","f_star_ice":"b7de76edcd","f_star_moon":"24c0467114","f_star_pierce":"47fa1e24b4","f_star_poison":"1b5449cfcf","f_star_rainbow":"e015080875","f_star_split":"1b5044eed9","f_star_thunder":"cca5c407ed","f_thunder_bomb":"115ff480e6","f_thunder_fire":"60456480df","f_thunder_ice":"49f3166388","f_thunder_moon":"05584d6268","f_thunder_pierce":"6685706ca5","f_thunder_poison":"53a208c823","f_thunder_rainbow":"8cd9f89412","f_thunder_split":"56e6135c51","f_thunder_star":"15fc693be7","floor_cave_L2":"769f49149e","floor_cave_L3":"77a7290515","floor_desert_L2":"64bf7d1b65","floor_desert_L3":"4af7c7cb0c","floor_forest_L2":"79d569d2df","floor_forest_L3":"3f062da55f","floor_glacier_L2":"1b41b2aa59","floor_glacier_L3":"2941e38eca","floor_mirror_L2":"1c3b5e5aa6","floor_mirror_L3":"bd6815e299","floor_overworld_L2":"a3ba8afee1","floor_overworld_L3":"7993935da5","floor_space_L2":"c13e871950","floor_space_L3":"61b0601b3a","floor_volcano_L2":"a719fa7d2f","floor_volcano_L3":"165f170e9b","forest_brk":"5141a724ae","forest_floor":"d4462d9a49","forest_wall":"8e876843e6","frame_common":"bf567e6635","frame_curse":"c09816715e","frame_epic":"dd97414bec","frame_legend":"b7a4eb53ea","frame_rare":"a226f32a61","fx_aura_sheet":"497d489658","fx_barrier_active":"1480080111","fx_barrier_break":"b5fe61cf69","fx_beam_end_sheet":"4adbd40a89","fx_beam_sheet":"607c548a62","fx_blackhole_lens":"d29dfad167","fx_blackhole_lens_generated":"0bf32b38ba","fx_blade":"cc239ad26b","fx_bolt_sheet":"5b117b5c95","fx_boom_sheet":"c7ddc1bc61","fx_chain":"6276676a4e","fx_clay_spark":"83566089b0","fx_comet_trail":"16191f9c25","fx_dark":"a6fc928af3","fx_ebeam_sheet":"0a1be9a39e","fx_escape_gate_sheet":"d0c9f11566","fx_evo_22":"813bba6278","fx_evo_23":"f92e039aaf","fx_evo_24":"df22bcfe69","fx_evo_25":"70f488e23f","fx_evo_26":"1bb43d1de2","fx_evo_27":"b228bdb2cb","fx_evo_28":"1cda4a9070","fx_evo_29":"eaa10c3d0c","fx_evo_30":"89520b1e49","fx_evo_31":"ae9ebd831e","fx_evo_32":"482330ffde","fx_evo_33":"a9c8c2cd86","fx_eyebeam_sheet":"0159979975","fx_fire":"1ffeb13127","fx_forbid_circle_sheet":"2f71a15fbd","fx_forbid_gate_sheet":"814e1866de","fx_forbid_orb_sheet":"98167969b1","fx_forbid_safe_sheet":"b7653b5206","fx_gaze_sheet":"3618216058","fx_heal":"f820f2af6c","fx_hit_sheet":"0f784610ae","fx_hoshi_mirror":"68279e3ec0","fx_ice":"d7206e0ffa","fx_letters_sheet":"b5e952946e","fx_luna_prison":"82ac0fee88","fx_meteor_fall":"8021734f5c","fx_meteor_impact":"d00b33de98","fx_orbit_trail":"93e729183b","fx_page_sheet":"ba30374212","fx_pebble":"509bf844a0","fx_poison":"dc959e220a","fx_pool_sheet":"5abc972925","fx_quake_sheet":"03ec2be32e","fx_ring_sheet":"88060e5b4d","fx_sat":"56d7a9c671","fx_smoke":"7a6fc64095","fx_star":"21c0ef638d","fx_target_marker":"148d608ed6","fx_thunder":"5222b4d8f4","fx_thunder_hammer":"1b846805a3","fx_tornado":"4335164b2a","fx_tornado_sheet":"ea4831a8b5","fx_wallwarn_sheet":"81b2e68d1d","fx_warn_sheet":"f3ed0b7d80","fx_wave_sheet":"ec3457aa94","glacier_brk":"9cb35c6356","glacier_floor":"886ec429bd","glacier_wall":"cf2ea59a58","ground_bg_nevra_tall":"4ecd1e43d3","ground_bg_nevra_wide":"57f56e1fe5","ground_bg_tall":"fd5e18918f","ground_bg_wide":"7404d3a791","hero":"3372a17ce1","hero_blessing_ghost":"4e8da83f75","hero_blessing_realm":"9885d217c7","hero_cheer":"55124a2f92","hero_curse":"2edc136f43","hero_curse_cheer":"f915efe350","hero_curse_down":"837398d4af","hero_curse_heal":"7204773aa4","hero_curse_hurt":"ccee763fb5","hero_curse_run0":"c3eaa8e3b3","hero_curse_run1":"5c29fea62f","hero_curse_run2":"07415bfd4d","hero_curse_run3":"158737b24f","hero_curse_run4":"bd4e4eff78","hero_curse_run5":"6da02bfc3b","hero_down":"07be75fe32","hero_goggle":"2e817c1861","hero_goggle_cheer":"0ec8bdd63b","hero_goggle_down":"3c61f6968b","hero_goggle_heal":"d584fbf0be","hero_goggle_hurt":"3abaa7c4cf","hero_ground":"ae0d0f83e7","hero_heal":"671b7fe782","hero_hoshi":"e52e518323","hero_hoshi_cheer":"88ab2c120b","hero_hoshi_down":"773204703f","hero_hoshi_heal":"7d437a5d37","hero_hoshi_hurt":"b2d2c3ee28","hero_hoshi_run0":"7f2b3dac52","hero_hoshi_run1":"4e62ccef63","hero_hoshi_run2":"3a56aee795","hero_hoshi_run3":"14fd796fbd","hero_hoshi_run4":"5799917771","hero_hoshi_run5":"ec5abf3534","hero_hurt":"c99da1c134","hero_ion":"8153541436","hero_ion_cheer":"8ad50343e7","hero_ion_down":"51af386311","hero_ion_heal":"5888b70fff","hero_ion_hurt":"222e76ee5f","hero_ion_young":"3e87aa051b","hero_kinoko":"a66e1ce984","hero_kinoko_cheer":"8aa2da3a96","hero_kinoko_down":"c55eb6bc69","hero_kinoko_heal":"1182b102b5","hero_kinoko_hurt":"c62ae093c2","hero_luna":"779a05fd0a","hero_luna_cheer":"1da0dada5c","hero_luna_down":"d7f1a05789","hero_luna_heal":"18d62e1315","hero_luna_hurt":"fae7169cb0","hero_mocha":"f5aad1af4c","hero_mocha_cheer":"ea91221644","hero_mocha_down":"ecacdd09b7","hero_mocha_heal":"0302533242","hero_mocha_hurt":"5230782d02","hero_neko":"3675f9640f","hero_neko_cheer":"b2ac76b719","hero_neko_down":"6e721eea38","hero_neko_heal":"aef8e7c751","hero_neko_hurt":"bf87ec5403","hero_neko_run0":"f983541662","hero_neko_run1":"2703b63885","hero_neko_run2":"91777947df","hero_neko_run3":"c63e8cc7b8","hero_neko_run4":"2895c34247","hero_neko_run5":"9fd33e4ed8","hero_title_c_title_dive":"9adfbfa99d","hero_yuki":"903eb5e943","hero_yuki_cheer":"f3d745ec6e","hero_yuki_down":"e4d4386464","hero_yuki_heal":"32a04777e7","hero_yuki_hurt":"88d5edeed3","hero_yuki_run0":"783b00d749","hero_yuki_run1":"a623dd8b0e","hero_yuki_run2":"ff92234988","hero_yuki_run3":"a5529dc070","hero_yuki_run4":"73f5da6676","hero_yuki_run5":"aa17d16f9f","hx_aftershot":"abe39fe4bf","hx_hollow":"50f039914c","hx_hourglass":"94d396e757","hx_sacrifice":"83dda207eb","hx_scar":"e0bb9d3dd9","hx_stride":"9f447c5d34","hx_tithe":"a011873fb4","hx_trial":"f1bdfc8b83","ic_bomb":"9f38a44fd2","ic_bottle":"e869800bc0","ic_bottle_0":"b0aee822a7","ic_bottle_1":"a91b938d58","ic_bottle_2":"f50cc098b3","ic_bottle_3":"83a1f5afca","ic_bottle_4":"2db360445f","ic_bottle_5":"da01dfecae","ic_bottle_6":"d6f77f8da3","ic_bottle_7":"a797cc389b","ic_bottle_8":"6e129ac46d","ic_bottle_9":"71c7c05f51","ic_coin":"918a34f978","ic_gear":"be90fef86b","ic_heart":"b071749407","ic_key":"0e934cfab1","ic_pot":"48fe6511e4","ic_potion":"18b1a5f9ac","ic_scroll":"8d2f54e280","ic_trophy":"cfeb9efbef","item_amulet":"59736f1b18","item_ashcup":"cb6077359b","item_barrel":"50daa8f2bd","item_bloodink":"943f7028d7","item_bonebell":"7d69dc8aac","item_caltrop":"1e19cddea2","item_candle":"a4fb423019","item_cat":"e586b1c8d5","item_catal":"fb9b4fac47","item_chain":"8c35a4f1ba","item_ckey":"9ac6f6f97e","item_decoy":"eb70cae593","item_emberh":"6d10efd722","item_eyejar":"a8d1f9ee87","item_feather":"1dd7ac5264","item_fruit":"275bfcd3ae","item_fuse":"f94d663033","item_fusec":"6d2091f7eb","item_goldbag":"6a696d4f07","item_hollow":"df449e3055","item_incense":"bcc8bf6124","item_loupe":"4ee8cace64","item_morph":"0216f7d229","item_oil":"f2d573bf95","item_oldmap":"cf16ff120d","item_pinseed":"5f03945295","item_quick":"a81f7a6cb1","item_rage":"ed3799e903","item_rain":"77577091c5","item_reroll":"eefe027bc2","item_rod":"52933263eb","item_sand":"622050c5a5","item_scope":"d64dff007d","item_seal":"ccee0c6fd3","item_shardi":"207f4dead6","item_smoke":"8961823e75","item_soulb":"507269ef6d","item_springs":"305f61e1ce","item_sprout":"98537b7c1a","item_stars":"50179f186e","item_twin":"04aadc8ee8","item_ward":"1a2e693c75","item_whet2":"d7677e08f6","item_whistle":"cd63c44250","little-hexes-logo-F":"19ea07cfe6","little-hexes-logo-clay-v9":"37c1bea4c3","map_cave":"0c82f69a99","map_cave_L2":"ad9f22b7ec","map_cave_L3":"0314e0899d","map_desert":"730ee10949","map_desert_L2":"125001084a","map_desert_L3":"5245557236","map_forest":"c3b766b011","map_forest_L2":"2f6abb06ee","map_forest_L3":"1e62e03b12","map_glacier":"a1182028b6","map_glacier_L2":"e2d41408c8","map_glacier_L3":"89a61e20af","map_mirror":"afd325cfed","map_mirror_L2":"762d545072","map_mirror_L3":"7d3269d97e","map_overworld":"f31a4243ad","map_overworld_L2":"5b4343ef55","map_overworld_L3":"a0c006c377","map_ruins":"f177e567be","map_ruins_L1":"513a02cf02","map_ruins_L2":"c0cc454244","map_ruins_L3":"2c3e30f536","map_space":"628ad1c3bf","map_space_L1":"6fc828c326","map_space_L2":"225b3fabf9","map_space_L3":"737b462107","map_volcano":"d758f5531d","map_volcano_L2":"9606a98762","map_volcano_L3":"ad927d8591","md_0":"f2de92199a","md_1":"a4bcedc948","md_10":"0a726f6ff0","md_11":"a0a8404af3","md_12":"020c862e23","md_2":"1d870a773a","md_3":"84cb9b699f","md_4":"fdeebb3627","md_5":"3ff6398126","md_6":"fda2fc0018","md_7":"272b815e3c","md_8":"81e2854648","md_9":"2b26d45fa2","mirror_brk":"3906311f51","mirror_floor":"b59bd57a4a","mirror_floor2":"384a134b68","mirror_floorscape":"1b101ae5bf","mirror_palace":"e2b97e3e13","mirror_shard":"0aa2c43187","mirror_wall":"5235e60533","node_abyss":"12a76f1e06","node_altar":"8c4f3a6aee","node_battle":"aa85a12367","node_boss":"2e2ca2a015","node_chest":"164016fd4a","node_elite":"fe96351bf8","node_event":"fb79387a5e","node_rest":"f3f38b3db5","node_rift":"dba7843881","node_shop":"f652e0a9ed","node_workshop":"774b8d8168","npc_fortune":"59ca185edc","npc_gear":"cab62f4ac3","npc_granny":"6b2208a9e8","npc_keeper":"c92945bf23","npc_merchant":"0ad72a1987","npc_mirror":"92d249aa3d","npc_ranger":"4472b548e7","omen_apothecary":"348c00970e","omen_blast":"91fb61b955","omen_chemist":"e85d679a2a","omen_choice":"873d346c28","omen_collector":"84834a62e4","omen_dawn":"a4bb458e61","omen_ember":"fafa6e7563","omen_focus":"7704690326","omen_forge":"5e7bf85b67","omen_forms":"b2110394bd","omen_gale":"d38d9c074c","omen_herbal":"fdf7b17bc8","omen_inn":"5828818d4a","omen_link":"fe7ba9dc47","omen_mason":"dd30e1d0ec","omen_nurture":"632a1a7c65","omen_parry":"d89cf6fa12","omen_pilgrim":"327463a908","omen_recall":"54ccc2f40f","omen_reserve":"83021d3676","omen_restraint":"04e5b5b88b","omen_rhythm":"8fe24850c5","omen_salvage":"71a8b299d4","omen_shapeseed":"30b2be7512","omen_solitary":"96c05a1c3b","omen_spectrum":"9428efdd6f","omen_still":"1981def951","omen_supplies":"6dc5835baf","omen_trader":"f41511576f","omen_trophy":"e853007cb0","omen_twin":"8a597783d6","omen_untouched":"7add7b62d7","omen_venom":"0b73128c76","overworld_brk":"96c77c6d6d","overworld_floor":"4bc9450c76","overworld_wall":"3394bb90f2","pk_big":"06a411142a","pk_boom":"77ba6d2a71","pk_curse":"2bdf5fc805","pk_dbl":"d849ede038","pk_fire":"8b1187bc48","pk_gold":"6e091133e8","pk_heal":"7525a49523","pk_magnet":"5db8500f83","pk_metal":"549123600e","pk_pierce":"c18b38e052","pk_roll":"6f1d096e51","pk_spd":"69c258babf","pk_star":"2bd2260ddf","pk_time":"aac87b0921","rare_beast_bear":"6d04be00ff","rare_beast_mantis":"bf8f76530f","rare_beast_mole":"13b6326293","rare_beast_wolf":"a9639e4720","rare_card_bear":"9c9270b1f3","rare_card_mantis":"0645de72d3","rare_card_mole":"a0614e03a2","rare_card_wolf":"4105d2b944","rare_exile_club":"4fe50066ec","rare_exile_club_back_strike":"fd24e1776e","rare_exile_club_front_strike":"cddaabc04a","rare_exile_cursed":"627c17eb9e","rare_exile_cursed_back_strike":"6d21409e62","rare_exile_cursed_front_strike":"91842187cc","rare_exile_empty":"6d4a96fe53","rare_exile_flame":"903b7b55fd","rare_exile_flint":"7a06a0b68d","rare_exile_flint_back_strike":"df71610472","rare_exile_flint_front_strike":"f259f22859","rare_exile_fx_arrow":"2b90ef6185","rare_exile_fx_club":"d290e53210","rare_exile_fx_cursed":"63a147ed77","rare_exile_fx_flint":"a49e1d6725","rare_exile_fx_pan":"6b244a63a4","rare_exile_fx_scythe":"7e099c1234","rare_exile_fx_spear":"cf5bc00e5f","rare_exile_fx_sword":"139def282c","rare_exile_great_back_strike":"8b44f2a66a","rare_exile_great_front_strike":"4b70882496","rare_exile_greatlift":"c149de1b76","rare_exile_greatslam":"34a1cf0dfe","rare_exile_inbetween_ember":"896e7e47b8","rare_exile_inbetween_half":"4863b366ec","rare_exile_inbetween_lift":"b7dae0786f","rare_exile_inbetween_stand":"d81d81660e","rare_exile_kneel":"ede89823c0","rare_exile_lance":"47121013a6","rare_exile_lance_back_strike":"edca72d135","rare_exile_lance_front_strike":"84ce10b02c","rare_exile_motion_crouch":"10b4db251b","rare_exile_motion_flint_wind":"206ff40df9","rare_exile_motion_guard":"e3c3b49434","rare_exile_motion_guard_back_idle":"b1cbe7fea3","rare_exile_motion_guard_front_idle":"f44dff8d26","rare_exile_motion_hurt":"8fcbe61a42","rare_exile_motion_panchaku_wind":"f82429187b","rare_exile_motion_sprint":"4f295b3dd0","rare_exile_pan":"e6041f3262","rare_exile_pan_back_0":"944a0f5a03","rare_exile_pan_back_1":"df60aa1de6","rare_exile_pan_back_2":"2606d057fd","rare_exile_pan_back_3":"96e15f9bbf","rare_exile_pan_back_4":"517af0ef36","rare_exile_pan_back_5":"486e54df53","rare_exile_pan_back_6":"c5030f0cc3","rare_exile_pan_back_7":"68de758ce5","rare_exile_pan_frame_0":"969db0524d","rare_exile_pan_frame_1":"f4cc1b4d09","rare_exile_pan_frame_2":"a7fc77ee35","rare_exile_pan_frame_3":"828b1363a9","rare_exile_pan_frame_4":"6379841b83","rare_exile_pan_frame_5":"fe979b1e22","rare_exile_pan_frame_6":"14c81f2c76","rare_exile_pan_frame_7":"a013c4eebf","rare_exile_pan_front_0":"f2fbd8b5d6","rare_exile_pan_front_1":"c4af9f3f2d","rare_exile_pan_front_2":"55dc92d5c2","rare_exile_pan_front_3":"5424cd7aa9","rare_exile_pan_front_4":"4130553c17","rare_exile_pan_front_5":"643162039c","rare_exile_pan_front_6":"ed83877966","rare_exile_pan_front_7":"3f6bb1a246","rare_exile_rise":"679d1b5432","rare_exile_roll":"650323ef9e","rare_exile_roll_phase_0":"b53ff3e5fa","rare_exile_roll_phase_1":"497dea7a92","rare_exile_roll_phase_2":"15558eb247","rare_exile_roll_phase_3":"e464764ba3","rare_exile_scythe":"4bcf6269dc","rare_exile_scythe_back_strike":"7b970accae","rare_exile_scythe_front_strike":"1cfd4078bc","rare_exile_turret":"470476efe3","rare_gate_exile":"f438a7dc73","rare_gate_key":"a985c2897a","rare_gate_nighthunter":"ecbee34cd9","rare_gate_ruined_floor":"03c38fd8e2","rare_gate_storykeeper":"0db37eeb1c","rare_gate_towerknight":"a4ee13b267","rare_iron_card_bash":"5f194b70f7","rare_iron_card_block":"c09989d8cc","rare_iron_card_offering":"bb8629e0c0","rare_iron_card_whirl":"403d28e145","rare_knight_fall":"767b60a5e9","rare_knight_impact":"d962a4d18f","rare_knight_inbetween_0":"2230595ba2","rare_knight_inbetween_1":"244c568f10","rare_knight_inbetween_2":"7df4ac7ca9","rare_knight_inbetween_3":"cd19dc7c0d","rare_knight_inbetween_4":"ee64f9c1a1","rare_knight_rise":"bb301918ea","rare_night_arcana":"ee85808d4d","rare_night_cross":"b49fdc0b79","rare_night_defeat":"37ef14a75b","rare_night_hover":"a15ef3c51c","rare_night_hurt":"5cc59a0cbb","rare_night_inbetween_0":"4945d9e3a7","rare_night_inbetween_1":"9f895de8ef","rare_night_inbetween_2":"a169e6e9f7","rare_night_inbetween_3":"3f12a351b2","rare_night_scythe_swing":"aad5b53582","rare_night_scythe_wind":"0f95e3e157","rare_night_water":"8c9c4617ee","rare_night_weapon_axe":"e2f251e353","rare_night_weapon_cross":"078dd83c68","rare_night_weapon_scythe":"f7d0ec4d3f","rare_night_weapon_wand":"540b95e430","rare_night_weapon_water":"8bfd7009df","rare_night_weapon_whip":"62efd09fd7","rare_night_whip":"b4de5c2110","rare_story_cards":"46c79ef334","rare_story_draw":"8f166c6013","rare_story_eyes":"26c6e79cd1","rare_story_gold":"19cb5a70e1","rare_story_hook":"bb317165b1","rare_story_inbetween_raise":"38c434ac08","rare_story_inbetween_reach":"554e780474","rare_story_inbetween_stride_a":"720072069f","rare_story_inbetween_stride_b":"d4b55a83ec","rare_story_mask_angler":"bd16f87980","rare_story_mask_prospector":"6c2e214107","rare_story_mask_trapper":"daa6c4db4f","rare_story_moon":"a680023d4a","rare_story_motion_aim":"81c9b4cba6","rare_story_motion_cast":"5dc2dd4088","rare_story_motion_down":"c143f1222f","rare_story_motion_hurt":"d88dc1145b","rare_story_motion_moon":"4832efb175","rare_story_motion_scale":"a6e5ffa666","rare_story_motion_snap":"4d9d0d5836","rare_story_motion_step":"51b4be28e3","rare_story_play":"7c1b069e83","rare_story_trap":"4a5730ec5d","rare_story_walk":"74a532b260","rare_tower_card":"a3f6b7c131","rare_tower_charge":"605bb333ad","rare_tower_collapse":"82bdc6b1c0","rare_tower_fracture":"fbfed54477","rare_tower_hurt":"0c45fbba82","rare_tower_slash":"84407faabf","rare_tower_sweep":"de221b6fce","rare_tower_transform":"f190f19a01","rare_tower_windup":"790f416262","sc_clear":"fda5c6dcb3","sc_ev_altar":"4d8e14b84e","sc_ev_ashaltar":"f369c8b248","sc_ev_bell":"59b3efee36","sc_ev_bonealtar":"85043f4738","sc_ev_fountain":"5eca114438","sc_ev_grave":"13bd147926","sc_ev_pilgrim":"78c510ee8c","sc_ev_shrine":"c3922e65d9","sc_ev_stone":"54f2917e90","sc_event":"5c5e0a7b47","sc_hoshi_gate":"818d39946b","sc_luna_prison":"ab63aefc78","sc_over":"2c46da75a2","sc_over_cut":"727f5a4c0d","sc_rest":"652ac3be40","sc_room_abyss":"5d4ed1f4ef","sc_room_altar":"93a4834d45","sc_room_rift":"10f4da58e6","sc_room_workshop":"93e14746d3","sc_shop":"2d8a9e2368","sg_desert_current":"2642c68c11","sg_glacier_fissure":"58bd8c19cd","sg_glacier_slide":"d521075afa","sg_mirror_morph":"9ef26bdc8b","sg_mirror_reflect":"cbbcebc3d2","sg_ow_apex":"30e682cc71","sg_ow_echo":"d6dfe78b39","sg_ow_morph":"8ccab306eb","sg_ow_pulse":"c619d5ddb2","sg_ow_shards":"ad8cc247df","sg_ow_wake":"a748685c79","sg_ruins_collapse":"2296246a35","sg_ruins_current":"80e37db7f9","sg_ruins_pressure":"750633268a","sg_space_mix":"a468dc9537","sg_space_pull":"5605b61c57","sg_space_repel":"ca90525c84","sg_volcano_vent":"24afd8e340","sp_glutton":"bc06bdc8c0","sp_pinata":"455d8195a9","sp_thief":"8f1e66ffa7","sp_wanderer":"afdddd00a5","sp_wanderer_big":"d57d3622e0","sp_wanderer_cast":"d439c10847","sp_wanderer_down":"ea44a9a20b","sp_wanderer_leave":"6d06f77195","space_brk":"19f6f7e089","space_floor":"771ddb8f3d","space_wall":"b504378080","terrain_cave_L1":"47b0783cf5","terrain_cave_L2":"6d2776dead","terrain_cave_L3":"ac2466a097","terrain_cave_brk":"40a0c76d35","terrain_cave_brk2":"b7ed05f578","terrain_cave_wall":"5a42f92ec3","terrain_cave_wall2":"772a309166","terrain_desert_L1":"8b6dbc767f","terrain_desert_L2":"7513b5fb77","terrain_desert_L3":"e1d37b247e","terrain_desert_brk":"e1219d0fb7","terrain_desert_brk2":"8d83e3d155","terrain_desert_wall":"b74bb5afea","terrain_desert_wall2":"e9b0545dc2","terrain_forest_L1":"cdadceed52","terrain_forest_L2":"8a41d847e9","terrain_forest_L3":"ddc4347624","terrain_forest_brk":"a7f48e4529","terrain_forest_brk2":"467be848fc","terrain_forest_wall":"1852fdaf67","terrain_forest_wall2":"4859defedb","terrain_glacier_L1":"6a71a5dcd7","terrain_glacier_L2":"dab483ef19","terrain_glacier_L3":"198cf95066","terrain_glacier_brk":"54d64cda23","terrain_glacier_brk2":"08433487ba","terrain_glacier_wall":"79b4d5957f","terrain_glacier_wall2":"46a9f24314","terrain_mirror_L1":"c56e97d1b7","terrain_mirror_L2":"6d08079772","terrain_mirror_L3":"c23bf5c5c4","terrain_mirror_brk":"583412df96","terrain_mirror_brk2":"2347981eed","terrain_mirror_wall":"2a20dbd8cd","terrain_mirror_wall2":"6092f63843","terrain_overworld_L1":"833074c235","terrain_overworld_L2":"227f35d931","terrain_overworld_L3":"12726d82ad","terrain_overworld_brk":"1d9151c4cd","terrain_overworld_brk2":"36ba8a753e","terrain_overworld_flow":"cd6c1fa0cf","terrain_overworld_wall":"0bd12bce77","terrain_overworld_wall2":"409e24a147","terrain_ruins_L1":"a3a958f003","terrain_ruins_L2":"70b7c80309","terrain_ruins_L3":"53e8ca0e20","terrain_ruins_brk":"5b2cf84248","terrain_ruins_brk2":"13eafa4e1f","terrain_ruins_wall":"5f826318f2","terrain_ruins_wall2":"a1443f9848","terrain_space_L1":"28d3977cc4","terrain_space_L2":"47bbbc2deb","terrain_space_L3":"f2ceabf172","terrain_space_brk":"029c4d0b4a","terrain_space_brk2":"f0c39cb0d9","terrain_space_wall":"5f8cb09b50","terrain_space_wall2":"047bbd9df7","terrain_volcano_L1":"87403a09f2","terrain_volcano_L2":"575ab2f6e2","terrain_volcano_L3":"5a7fa56f11","terrain_volcano_brk":"574a64fc3e","terrain_volcano_brk2":"4941920676","terrain_volcano_wall":"ca8e75c918","terrain_volcano_wall2":"c12b96bf12","title-motion-v2/c_pair_leap":"901e4479e2","title-motion-v2/c_pair_push":"9ab617bdf7","title-motion-v2/c_pair_rise":"d1577d6b59","title-motion-v2/c_pair_turn":"701d0dfc82","title-motion-v2/c_pair_wait":"36bdb3b064","title-motion-v2/c_pair_wait_wind_sheet":"7ccf3c9e4b","title-motion-v2/c_trio_leap":"826b0dd494","title-motion-v2/c_trio_push":"0faeb134a1","title-motion-v2/c_trio_rise":"8d7d4eb5bc","title-motion-v2/c_trio_turn":"d566a6079d","title-motion-v2/c_trio_wait":"66e987d890","title-motion-v2/c_trio_wait_wind_sheet":"9c934888b3","title-motion-v2/hero_ground":"0be548e359","title-motion-v2/hero_ground_wind_sheet":"650c45198c","title-motion-v2/hero_title_broom":"34840532ee","title-motion-v2/hero_title_c_title_dive":"7f7ca2648b","title-motion-v2/hero_title_catch_broom":"d2feabe2e1","title-motion-v2/hero_title_crouch":"9e13ae538f","title-motion-v2/hero_title_ground_catch":"3bbc87482c","title-motion-v2/hero_title_ground_reach":"77d778f9ea","title-motion-v2/hero_title_mount_broom":"9a10b32d51","title-motion-v2/hero_title_push":"fae64c1b35","title-motion-v2/hero_title_reach_broom":"95c7043d30","title-motion-v2/hero_title_rise":"e89f298e52","title-motion-v2/inbetween/blue_pose0_1":"7b97ef468e","title-motion-v2/inbetween/blue_pose0_2":"685b418565","title-motion-v2/inbetween/blue_pose1_1":"3840766baa","title-motion-v2/inbetween/blue_pose1_2":"fcf2ce5ead","title-motion-v2/inbetween/blue_pose2_1":"f862af6976","title-motion-v2/inbetween/blue_pose2_2":"e4db492156","title-motion-v2/inbetween/blue_pose3_1":"9c4f54395f","title-motion-v2/inbetween/blue_pose3_2":"df826cd9db","title-motion-v2/inbetween/blue_pose4_1":"4b1920fca5","title-motion-v2/inbetween/blue_pose4_2":"737cde0019","title-motion-v2/inbetween/blue_pose5_1":"e75f23dcb7","title-motion-v2/inbetween/blue_pose5_2":"4942bacc3f","title-motion-v2/inbetween/blue_pose6_1":"bd44c77833","title-motion-v2/inbetween/blue_pose6_2":"7e2a840cf5","title-motion-v2/inbetween/blue_wind_1":"bda6254dd4","title-motion-v2/inbetween/blue_wind_2":"f7a555a06f","title-motion-v2/inbetween/pair_pose0_1":"c5de39a6b2","title-motion-v2/inbetween/pair_pose0_2":"0a25367847","title-motion-v2/inbetween/pair_pose1_1":"25af1ff875","title-motion-v2/inbetween/pair_pose1_2":"886180256c","title-motion-v2/inbetween/pair_pose2_1":"6fb1168db4","title-motion-v2/inbetween/pair_pose2_2":"96f0c2f4d8","title-motion-v2/inbetween/pair_pose3_1":"d70e7d6a01","title-motion-v2/inbetween/pair_pose3_2":"40feab76f7","title-motion-v2/inbetween/pair_wind_1":"224402cfe9","title-motion-v2/inbetween/pair_wind_2":"b6f608e9ea","title-motion-v2/inbetween/trio_pose0_1":"b617bad854","title-motion-v2/inbetween/trio_pose0_2":"700382f0d4","title-motion-v2/inbetween/trio_pose1_1":"b8cf9913a3","title-motion-v2/inbetween/trio_pose1_2":"c42fa3f1f4","title-motion-v2/inbetween/trio_pose2_1":"28d7aaf7a6","title-motion-v2/inbetween/trio_pose2_2":"9011d5ca8b","title-motion-v2/inbetween/trio_pose3_1":"2374dad3f1","title-motion-v2/inbetween/trio_pose3_2":"931764169f","title-motion-v2/inbetween/trio_wind_1":"cf7fa8907c","title-motion-v2/inbetween/trio_wind_2":"78a181eef6","title_c_clouddark":"a1504e4d01","title_c_cloudlight":"1b64661b85","title_c_front":"ea8a48006b","title_c_rock1":"a9c6973efd","title_c_rock2":"aae3ee29f0","title_c_rock3":"91902d1193","title_nevra_gate":"15c02a59de","tu_fire":"4905853158","tu_fuse":"74a24747d3","tu_item":"eeae6e8041","tu_map":"6a05a98027","tu_move":"596a323613","tu_wall":"702dd69642","ui_ach":"5f93eed9e4","ui_boss":"894bb50ec0","ui_clear":"da0f80f563","ui_heal":"8c6c201af2","ui_hit":"d7ebb866a7","ui_hp":"94117d48ad","volcano_brk":"0c0106141f","volcano_floor":"5dae146a57","volcano_wall":"1328af46cd","wind_c_pair_wait":"cafd7fa9cc","wind_c_trio_wait":"8455375f30","wind_hero_ground":"3a058a5a54"};
// ASSET_REVISIONS_END
const assetUrl=(name,retry=0)=>{const rev=ASSET_REVISIONS[name],q=rev?'?v='+rev:'';return `assets/${name}.webp${q}${retry?(q?'&':'?')+'r='+retry:''}`;};
// 見た目の順（合成シートの色の並びと同じ）
const OLD_ELS = ['fire','ice','thunder','pierce','split','bomb','poison','star','rainbow','moon']; // 合成の絵（f_a_b）があるのはこの10種だけ
const NEW_ELS = ['vamp','accel','laser','bug','rang','blade','grav','wind','mirror','seed','barrier','water','bubble'];
const FORM_ELS = ['wave','aura','bolt','tornado','sat','quake','chain','egg','virus']; // 2026-12-26 玉以外のカタチ（春さんの決め。数字は仮・絵は仮） // 第2弾の基本の玉（2026-12-26）
// 形段階は色・レベル・既存の進化レシピとは独立。絵が未納の段階は旧基本絵で表示。
const RANK_FORMS = [...FORM_ELS,'laser','blade','barrier'];
const FORM_RANK_ART = RANK_FORMS.filter(k=>k!=='barrier').flatMap(k=>[2,3].map(r=>'evoform_'+k+'_'+r)); // 各形Ⅱ・Ⅲの専用粘土アイコン
const FORM_RANK_DESC = {
  wave:['二連波を放つ','三連波を放つ'],
  aura:['内側にもう一つの輪が発動','内側と中間に輪を重ねる'],
  bolt:['全員への雷槌を時間差で2回','全員への雷槌を時間差で3回'],
  tornado:['左右に双渦を放つ','中央と左右に三つの渦を放つ'],
  sat:['二重楕円の主衛星4つ、それぞれに小衛星1つ・弾相殺は合計5回まで','三重楕円の主衛星6つ、それぞれに小衛星2つ・弾相殺は合計6回まで'],
  quake:['発射地点を中心に全周へ円状衝撃波','同じ発射地点から全周の衝撃波を時間差で2回'],
  chain:['鎖がもう1体へ分岐','鎖が最大2体へ追加分岐'],
  egg:['同時に2個の寄生卵を放つ','同時に3個の寄生卵を放つ'],
  virus:['二つの胞子を放つ。感染8秒、範囲・拡散回数が増え、味方は同時4体・最長8秒','三つの胞子を放つ。感染9秒、さらに広がり、味方は同時5体・最長10秒'],
  laser:['左右に2本のレーザー','中央と左右に3本のレーザー'],
  blade:['回転刃を2枚放つ','回転刃を3枚放つ'],
  barrier:['発射で張ったバリアがある間、接触・突進・打撃などの物理攻撃を無効化（物理では消えない）。魔法弾1発で消える。光線・呪い・地形ダメージは防げない','物理攻撃を無効化し、魔法弾2発まで防ぐ。発射で2発分に戻る（重複なし）。光線・呪い・地形ダメージは防げない'],
};
const EGG_RULES={mainCap:30,miniCap:8,colorCap:16,hostMain:6,hostMini:2,hostColor:3,miniPerSource:2,colorLife:3,miniLife:4,flightTime:3.2,dotInterval:.5,mainDot:.18,colorDot:.10,attachHit:.35,rankPower:[1,.6,.5]};
const BALL_UNLOCKS = {echo:'combo100',clock:'nodmg',deflect:'rift_win',comet:'w_volcano',seal:'asc_level_3',resonance:'jackpot'};
const UNLOCKABLE_BALLS = {
  echo:'1戦で100コンボを達成', clock:'無傷で戦闘に3回勝利', deflect:'異界の裂け目の試練に勝利', comet:'火山をクリア', seal:'アセンション3を達成', resonance:'合成大成功を発見'
};
const ELS = [...OLD_ELS, ...NEW_ELS, ...FORM_ELS, ...Object.keys(BALL_UNLOCKS)];
const BALLS = {
  moon:   {name:'月',   col:'#f5d9a8', desc:'敵を追尾'},
  fire:   {name:'炎',   col:'#ff7a3a', desc:'命中した敵を燃やす'},
  ice:    {name:'氷',   col:'#9fdcff', desc:'減速・一定確率で凍結'},
  thunder:{name:'雷',   col:'#ffdc4a', desc:'近くの敵へ電撃が連鎖'},
  pierce: {name:'針',   col:'#b377f0', desc:'敵を貫通'},
  split:  {name:'双子', col:'#9be8cc', desc:'命中時に小玉を放つ'},
  bomb:   {name:'爆弾', col:'#ff9a5a', desc:'命中すると周囲が爆発'},
  poison: {name:'毒',   col:'#9be03a', desc:'毒を重ねて継続ダメージ'},
  star:   {name:'星',   col:'#ffc83a', desc:'高い会心率'},
  rainbow:{name:'虹',   col:'#ff9ad0', desc:'壁や敵で跳ね返るたびに威力が上がる', detail:'丸い玉は反射のたびに威力が上がる。Lv1では1回につき+16%、Lvが1上がるごとに上昇量が3ポイント増える。波・竜巻・オーラなどは発射から0.4秒ごとに上昇し、波・竜巻は壁での反射でも上昇する。レーザーは0.15秒ごとと反射した区間ごと。雷撃は対象の敵が1体、2体、4体…と増えるごとに上昇する。これらの形では最大8段階。通常の威力倍率は最大2.6倍、流れ星玉は3.4倍まで。'},
  vamp:   {name:'吸血',   col:'#e0505a', desc:'命中時、一定確率でHP回復'},
  accel:  {name:'加速',   col:'#ff9a4a', desc:'壁や敵で跳ね返るたびに玉が速くなる', detail:'丸い玉は反射のたびに速度が上がる。Lv1では1回につき+10%、Lvが1上がるごとに上昇量が2ポイント増える。波・竜巻・刃などは発射から0.4秒ごとに速くなり、波・竜巻は壁での反射でも加速する。オーラや卵の連続攻撃の間隔も短くなる。衛星は公転だけが加速する。レーザーは0.15秒ごとと反射した区間ごとに攻撃間隔が短くなる。雷撃は対象数が1体、2体、4体…と増えるごとに落雷までが短くなり、再装填も最大1.5倍の速さになる。加速は最大8段階、最大2倍。'},
  laser:  {name:'レーザー', notama:true, col:'#8ac8ff', desc:'超高速の貫通光線'},
  bug:    {name:'虫',     col:'#8aa850', desc:'命中時、追尾する小さな虫を放つ'},
  rang:   {name:'ブーメラン', col:'#c08ae0', desc:'遠くまで飛び、往復で攻撃'},
  blade:  {name:'刃',     notama:true, col:'#7a8ac8', desc:'貫通斬撃・会心時2連撃'},
  grav:   {name:'重力',   col:'#9a70c8', desc:'着弾点に敵を引き寄せる'},
  wind:   {name:'風',     col:'#9ad8c0', desc:'敵を大きく吹き飛ばす'},
  mirror: {name:'鏡',     col:'#f0d060', desc:'接触した敵弾を消す'},
  /* cdesc = 新しい形を「色」にしたときの効き目（仮・12/27 春さん「両方」） */
  wave:   {name:'波',     notama:true, form:'wave', fo:true, col:'#7ad0ff', cdesc:'敵を軽く押し流す', desc:'弧状の波で複数の敵を攻撃。壁で1回反射'},
  aura:   {name:'オーラ', notama:true, form:'aura', fo:true, col:'#c0f07a', cdesc:'着弾点の光の輪で継続ダメージ', desc:'光の輪の内側に継続ダメージ（敵弾は防がない）'},
  bolt:   {name:'雷撃',   notama:true, form:'bolt', fo:true, col:'#ffe95a', cdesc:'命中地点に落雷。周囲最大3体に威力45%の追加攻撃（0.7秒に1回）', desc:'活動中の敵全員に雷槌を同時に落とす。敵数に応じて1体あたりの威力が変わる'},
  tornado:{name:'竜巻',   notama:true, form:'tornado', fo:true, col:'#b8f0e0', cdesc:'命中時、小竜巻で周囲の敵を引き寄せる', desc:'ゆっくり進む竜巻で敵を引き寄せ、継続ダメージ'},
  sat:    {name:'衛星',   notama:true, form:'sat', fo:true, col:'#ffb0e0', cdesc:'小衛星1つが玉の周りを旋回し、触れた敵を追撃。敵弾を1発まで相殺', desc:'発射方向の長い楕円軌道を旋回。接触した敵を連続攻撃し、敵弾を4発まで相殺（0.45秒に1回）'},
  quake:  {name:'衝撃波', notama:true, form:'quake', fo:true, col:'#e0b070', cdesc:'命中時に減速', desc:'前方に弧状の地割れを起こす。壁に当たった方向だけ止まり、命中した敵を減速'},
  chain:  {name:'鎖',     notama:true, form:'chain', fo:true, col:'#c8c8d8', cdesc:'命中時に短時間拘束', desc:'命中した敵と近くの2体を鎖で切り裂く'},
  egg:    {name:'卵',notama:true,form:'egg',fo:true,col:'#bd796c',cdesc:'命中した敵に3秒間寄生し、継続ダメージ。武器ごとに1個まで、宿主の撃破時に1回移動',desc:'敵に寄生し継続ダメージ。宿主が倒れると次の敵へ（戦闘中持続）'},
  virus:  {name:'ウイルス',notama:true,form:'virus',fo:true,col:'#b86a84',cdesc:'命中した敵を4秒間感染させる。感染した通常敵を倒すと弱い味方に（同時1体、最長5秒、拡散なし）',desc:'胞子で敵を7秒間感染させる。近くの敵にも広がり、感染した通常敵を倒すと弱い味方に（同時3体、最長6秒。味方が倒した敵は復活しない）'},
  seed:   {name:'種',     col:'#a07850', desc:'着弾点に花が咲き、近くの敵を撃つ'},
  echo: {name:'こだま', col:'#ae95e6', desc:'命中した敵へ0.35秒後に残響（威力40%、0.45秒に1回）'},
  clock:{name:'時', col:'#84c6e9', desc:'命中地点から2.2マス以内の敵弾の速度を1.2秒間45%に（0.6秒に1回）'},
  deflect:{name:'磁針', col:'#d25173', desc:'命中地点から2.6マス以内の敵弾1発を吸収し、威力65%で反撃（0.55秒に1回）'},
  comet:{name:'彗星', col:'#60d6cc', desc:'玉の軌跡に光の尾を残し、触れた敵にダメージ'},
  seal:{name:'封印', col:'#936ac7', desc:'命中時、新たな攻撃・ギミックを0.9秒封印（再発動2.6秒）。ボス・エリートは0.4秒（再発動4.5秒）'},
  resonance:{name:'共鳴', col:'#e8a36d', desc:'命中時、発射待ちの別の玉1つを0.7秒早く発射（0.6秒に1回）'},
  barrier:{name:'バリア', col:'#78d8d0', desc:'発射ごとにバリアを張り、次の敵弾1発を防ぐ（重複なし）'},
  water:  {name:'水', col:'#5cbce8', desc:'水滴をつけ、別の玉の命中で追撃', detail:'命中した敵に2.5秒間水滴をつける。別の玉が命中すると水滴が消え、水滴をつけた玉の威力35%で追加攻撃。雷・雷撃のついた玉なら55%。同じ玉やその小玉だけでは発動しない。追撃後1.2秒は同じ敵に再付着しない。'},
  bubble: {name:'泡', col:'#b8e4e7', desc:'敵についた泡が弾け、周囲も攻撃', detail:'命中した敵に1.5秒間泡をつける。次の玉の命中（同時の連打は1回扱い）、または時間経過で弾け、泡をつけた玉の威力55%でその敵と近くの敵最大3体を追加攻撃（壁越しには届かない）。泡が弾けた後1.2秒は同じ敵に再付着しない。'},

};
// a=基準(形) b=相手(色)。 ordered の2つは順番ちがいで別の進化になる
const EVOS = [
  {a:'fire',   b:'bomb',    ordered:true, name:'溶岩玉',   col:'#ff6a2a', desc:'着弾点に溶岩を残す'},
  {a:'ice',    b:'split',   name:'双晶玉',   col:'#b8ecff', desc:'飛び散る氷片で凍結しやすい'},
  {a:'thunder',b:'pierce',  name:'雷槍玉',   col:'#ffe24a', desc:'高速貫通・連鎖電撃'},
  {a:'poison', b:'fire',    name:'毒炎玉',   col:'#8fe04a', desc:'毒と炎のダメージが2倍'},
  {a:'rainbow',b:'star',    name:'流れ星玉', col:'#ffb0e0', desc:'3回反射で必ず会心'},
  {a:'bomb',   b:'fire',    ordered:true, name:'爆炎玉',   col:'#ffa040', desc:'広範囲に爆発'},
  {a:'moon',   b:'ice',     name:'氷月玉',   col:'#a8c8ff', desc:'強い追尾と凍結'},
  {a:'pierce', b:'poison',  name:'毒針玉',   col:'#b070f0', desc:'敵を貫通して猛毒を与え、撃破すると毒が広がる'},
];
// 第2弾の進化（注文書の14個）。k は効き目の名前
EVOS.push(
  {a:'thunder', b:'rang',   k:'tour', name:'巡りの雷玉',   col:'#ffe45a', desc:'命中ごとに別の敵へ連鎖し、全員に当たると帰還'},
  {a:'ice',     b:'grav',   k:'zero', name:'絶対零度玉',   col:'#bfe8ff', desc:'命中時、周囲を一斉凍結'},
  {a:'vamp',    b:'blade',  k:'fang', name:'吸血鬼の牙玉', col:'#d0303a', desc:'貫通斬撃・命中ごとにHP回復'},
  {a:'laser',   b:'blade',  k:'sword', name:'光の剣玉',     col:'#c8ecff', desc:'幅広い光の剣で前方を薙ぎ払い、命中地点の周囲も斬る'},
  {a:'wind',    b:'thunder',k:'storm', name:'嵐の玉',       col:'#8ad0ff', desc:'吹き飛ばした敵に落雷'},
  {a:'bug',     b:'poison', k:'queen', name:'虫の女王玉',   col:'#9ad040', desc:'毒の虫の群れを放つ'},
  {a:'seed',    b:'rainbow',k:'garden', name:'花園の玉',     col:'#ffa8d8', desc:'反射地点に花を咲かせる'},
  {a:'accel',   b:'star',   k:'meteor', name:'加速流星玉',   col:'#ffc860', desc:'加速で会心率上昇、速度2倍で必ず会心'},
  {els:['fire','ice','thunder'],           a:'fire', b:'ice',    k:'trio', name:'三重奏の玉',       col:'#ff9a60', desc:'強い炎・凍結・命中地点への落雷を順に発動。雷は近くの敵にも連鎖'},
  {els:['grav','moon','star'],             a:'grav', b:'moon',   k:'eater', name:'星喰いの玉',       col:'#5a3a8a', desc:'ブラックホールで敵を引き寄せ、大ダメージ'},
  {els:['mirror','split','rainbow'],       a:'mirror', b:'split',k:'maze', name:'鏡の迷宮玉',       col:'#f0e0a0', desc:'消した敵弾を自分の玉に変える'},
  {els:['fire','ice','thunder','poison'],  a:'fire', b:'ice',    k:'genesis', name:'創世の玉',         col:'#fff0c0', desc:'命中した敵と周囲に全属性効果'},
  {els:['grav','blade','vamp','bomb'],     a:'grav', b:'blade',  k:'end', name:'終焉の玉',         col:'#801828', desc:'命中時、周囲の敵を引き寄せて斬る'},
  {els:['rang','accel','moon','pierce'],   a:'rang', b:'accel',  k:'eternal', name:'永遠のブーメラン', col:'#ffd860', desc:'10秒間、戻らず敵から敵へ飛び続ける'},
);
// 第3弾はセーブ互換のため末尾に追加（22〜28）。既存ID・レシピ・画像を動かさない。
EVOS.push(
  {a:'laser', b:'echo', k:'echoBeam', name:'残響光線', col:'#ae95e6', desc:'0.35秒後、同じ軌道に威力48%の光線を放つ。残響は連鎖しない（別の形では命中した敵に残響）'},
  {a:'tornado', b:'grav', k:'vortexCore', name:'渦の核', col:'#8673ce', desc:'敵を強く引き寄せ、消滅時に収縮して爆発する。引き寄せた敵や命中した敵の数に応じて威力と範囲が上がる。同じ敵は1体分として数える（最大8体分）'},
  {a:'barrier', b:'deflect', k:'reversalShield', name:'逆襲の鏡盾', col:'#c1dff4', desc:'敵弾を防ぐか吸収するたびに力を蓄える。3発で近くの敵最大3体に反撃（バリアは1発分）'},
  {a:'egg', b:'clock', k:'timeCocoon', name:'時の繭', col:'#8dbebc', desc:'宿主を減速させ、2秒後に孵化の衝撃を3回放つ。宿主ごとに1回、倒れると次の敵へ移動'},
  {a:'comet', b:'rainbow', k:'prismaticTrail', name:'彗光の軌跡', col:'#9ce5d9', desc:'反射するたびに、以降の残光の威力+25%、持続時間+0.18秒（最大5反射）。残光は通常攻撃を再発動しない'},
  {a:'laser', b:'fire', els:['laser','fire','poison'], k:'radiationBeam', name:'放射熱線', col:'#ffad68', desc:'幅広い高温の光線で炎と毒を付与。照射後も同じ軌道に0.85秒間熱が残り、触れた敵に継続ダメージ（別の形では命中後に遅れて熱が広がる）'},
  {a:'star', b:'moon', els:['star','moon','grav'], baseOnly:'star', k:'neutronStar', name:'中性子星弾', col:'#e1d8ff', desc:'星を形にしたときだけ進化。会心率が高く、追尾・貫通する弾。命中地点から3拍の重力脈動で周囲最大4体を攻撃（0.8秒に1回）'},
  {a:'quake',b:'bomb',k:'eQuakeBlast',name:'爆砕地鳴り',col:'#e89a57',desc:'衝撃波に沿って地面が最大3か所、時間差で爆発する。壁は越えない'},
  {a:'aura',b:'seed',k:'eBloomHalo',name:'花環の聖域',col:'#e5b3b5',desc:'自分の周りに3輪の花が咲き、移動に追従して短時間近くの敵を撃つ'},
  {a:'sat',b:'blade',k:'eBladeRing',name:'刃環',col:'#a7cecf',desc:'刃の衛星が回転し、触れた敵を追撃する。重なった刃の連続斬撃には上限'},
  {a:'wind',b:'poison',k:'eVenomMist',name:'毒風の霧',col:'#91b86e',desc:'命中地点から風に乗って毒霧が進み、近くの敵に毒を拡散する'},
  {a:'chain',b:'vamp',k:'eSoulChain',name:'吸魂の鎖',col:'#b75c81',desc:'鎖で傷つけた敵を追撃し、HPを1ずつ吸収する。異なる3体まで、1発射につき最大3HP'},
);
// 第4弾：50案と5属性の上位進化。IDは末尾追記。
EVOS.push(
  {"a":"grav","b":"clock","els":["grav","clock"],"k":"newE01","name":"時空の井戸","col":"#7667bf","desc":"着弾点に時空の井戸が生まれ、敵と敵弾を引き寄せて速度を落とす。蓄えた分だけ反撃を放つ。","visual":"青紫の粘土が内へたわむ渦、時計のような段階的な波紋"},
  {"a":"laser","b":"grav","els":["laser","grav"],"k":"newE02","name":"重力レンズ","col":"#a6b7ef","desc":"近くの敵が作る重力場によって光線が曲がり、離れた敵にも届く。照準次第で攻撃を重ねられる。","visual":"曲がった光の帯と空間の歪み"},
  {"a":"deflect","b":"thunder","els":["deflect","thunder","wind"],"k":"newE03","name":"磁気嵐","col":"#4dd5ce","desc":"吸収した敵弾の周囲で放電し、近くの敵を電撃で攻撃する。","visual":"弧を描く磁気の帯と枝分かれする雷"},
  {"a":"ice","b":"fire","els":["ice","fire","clock"],"k":"newE04","name":"相転移","col":"#efb281","desc":"命中した敵を凍結させ、時間差で加熱する。最後に周囲へ衝撃が広がる。","visual":"白い霜、橙の熱、亀裂が弾ける短い3段演出"},
  {"a":"quake","b":"resonance","els":["quake","resonance"],"k":"newE05","name":"共振崩壊","col":"#bfa3ef","desc":"同じ地点で複数の波が重なると大きな衝撃が起きる。連射や反射で波を重ねやすい。","visual":"2つの波紋が重なった部分だけ隆起する粘土の波"},
  {"a":"laser","b":"rainbow","els":["laser","rainbow","echo"],"k":"newE06","name":"光干渉","col":"#cca4f0","desc":"反射した光が交差する地点で、時間差の追加攻撃が起きる。","visual":"虹色の2本の光と交差する明るい結節"},
  {"a":"wind","b":"fire","els":["wind","fire","thunder"],"k":"newE07","name":"プラズマ嵐","col":"#ff966f","desc":"吹き飛ばした敵に高温の放電がついていき、着地地点で周囲へ広がる。","visual":"橙・白・紫の熱風と電弧"},
  {"a":"comet","b":"grav","els":["comet","grav","accel"],"k":"newE08","name":"重力スイングバイ","col":"#9f8ed2","desc":"敵の近くを大きく回り込んだ玉が加速して別の敵に向かい、光の尾でも攻撃する。","visual":"惑星をかすめるような弧状の光の尾"},
  {"a":"wave","b":"ice","els":["wave","ice","accel"],"k":"newE09","name":"超流動波","col":"#a8def4","desc":"壁で反射すると、反射地点から細い波が2本に分かれて進む。","visual":"青白い液体粘土が床に沿って走る波"},
  {"a":"mirror","b":"clock","els":["mirror","clock","star"],"k":"newE10","name":"光子の牢獄","col":"#eed6a1","desc":"消した敵弾を小さな光に変えて閉じ込め、一定時間後に全方位へ放つ。","visual":"脈打つ半透明の粘土球から光片が飛び散る"},
  {"a":"mirror","b":"echo","els":["mirror","echo"],"k":"newE11","name":"量子の残像","col":"#d1b2ec","desc":"壁で反射した玉の軌道を、残像が少し遅れてたどる。","visual":"淡い紫の輪郭を持つ半透明の反射像"},
  {"a":"wave","b":"grav","els":["wave","grav","moon"],"k":"newE12","name":"潮汐破壊","col":"#9db9ee","desc":"月の引力に似た2本の波が敵を両側から引っ張り、交差点で大きく切り裂く。","visual":"銀の三日月状の波と紫の潮流"},
  {"a":"deflect","b":"grav","els":["deflect","grav","mirror"],"k":"newE13","name":"磁極反転","col":"#df9cad","desc":"敵を引き寄せた後、時間差で押し返す。敵弾も押し返す。","visual":"二色の粘土の極が引き寄せ合い、弾ける"},
  {"a":"tornado","b":"fire","els":["tornado","fire","ice"],"k":"newE14","name":"熱対流の竜巻","col":"#b9d8ef","desc":"竜巻の外側は氷、中心は熱。敵を中心へ引き寄せると追加ダメージが発生する。","visual":"冷気と熱気が二重螺旋で回る"},
  {"a":"aura","b":"blade","els":["aura","blade","tornado"],"k":"newE15","name":"かまいたち","col":"#9ad6bd","desc":"自分の周りに刃の風が渦巻き、外周から風刃を飛ばす。","visual":"手作り粘土の薄緑の螺旋、銀色の複数の鎌形斬撃"},
  {"a":"blade","b":"star","els":["blade","star","thunder","rainbow"],"k":"newE16","name":"エクスカリバー","col":"#ffe27c","desc":"斬撃で剣に魔力を溜め、5回分溜まると前方へ巨大な黄金の斬撃を放つ。","visual":"剣形の黄金光が育ち、長い横断斬撃が炸裂"},
  {"a":"blade","b":"clock","els":["blade","clock"],"k":"newE17","name":"時重斬","col":"#a7b6e7","desc":"一度斬った場所を少し遅れてもう一度斬る。敵を最初の切断位置に留めると有利。","visual":"時間差で重なる銀・青の斬撃痕"},
  {"a":"bolt","b":"chain","els":["bolt","chain","resonance"],"k":"newE18","name":"雷神の鎖","col":"#ffe36d","desc":"鎖でつないだ敵に雷槌が一斉に落ち、続いて余震が起きる。","visual":"鎖で結ばれた複数の雷槌の同時落下"},
  {"a":"blade","b":"wave","els":["blade","wave","wind"],"k":"newE19","name":"裂空の扇","col":"#a9dbcd","desc":"風切り刃を扇状に3方向へ飛ばす。距離を調整して刃を交差させる。","visual":"細長い3枚の粘土刃が空気を切る"},
  {"a":"sat","b":"clock","els":["sat","clock","accel"],"k":"newE20","name":"秒針の舞","col":"#eeb2e3","desc":"周囲の衛星が徐々に加速し、一周ごとに追撃する。","visual":"時計の針のような刃が加速し、淡い残像が伸びる"},
  {"a":"star","b":"accel","els":["star","accel","barrier"],"k":"newE21","name":"蓄星弾","col":"#efd988","desc":"反射や防御で力を4回分溜めると、次の命中で大きな衝撃が起きる。","visual":"星の核が段階的に大きくなり、星屑が弾ける"},
  {"a":"accel","b":"pierce","els":["accel","pierce","wave"],"k":"newE22","name":"音速破砕","col":"#a6d6f0","desc":"速度が通常の1.55倍以上に達した後の最初の命中で、音の衝撃波が発生する。速いほど衝撃波が広がる。","visual":"青白い圧縮された衝撃の輪が弾ける"},
  {"a":"laser","b":"comet","els":["laser","comet"],"k":"newE23","name":"流光の軌道","col":"#94d9e5","desc":"光線の軌道に短時間、残光が残り、触れた敵に継続ダメージ。","visual":"高温の青い光の帯が尾を引く"},
  {"a":"laser","b":"mirror","els":["laser","mirror","rainbow"],"k":"newE24","name":"鏡網光線","col":"#e3c3f2","desc":"壁で反射した地点から短い光を分岐させ、網のように広がった光が逃げ道を制圧する。","visual":"偏光した光線が交差する粘土の網"},
  {"a":"virus","b":"seed","els":["virus","seed"],"k":"newE25","name":"菌糸の楽園","col":"#b8a2d8","desc":"感染した敵を倒すと胞子花が咲き、次の敵へ胞子を飛ばす。","visual":"胞子の粘土粒と淡い紫の菌糸花"},
  {"a":"seed","b":"ice","els":["seed","ice"],"k":"newE26","name":"氷晶林","col":"#c0edfa","desc":"花の代わりに氷晶が育ち、近くの敵に細い氷針を放つ。硬い敵も減速させる。","visual":"地面から透明感を持つ青白い結晶が生える"},
  {"a":"tornado","b":"fire","els":["tornado","fire","seed"],"k":"newE27","name":"灼花の渦","col":"#f7ad76","desc":"竜巻が敵を燃やしながら引き寄せ、消滅地点に短時間、炎の花が咲く。","visual":"橙の渦が収縮し花びらの火が発生"},
  {"a":"egg","b":"virus","els":["egg","virus","split"],"k":"newE28","name":"二重螺旋","col":"#a99dbd","desc":"寄生先の敵を倒すと、感染した別の敵の位置へ少数の小卵を移す。感染した敵がいないと連鎖しない。","visual":"二重螺旋の粘土の紐と小さな光粒"},
  {"a":"bug","b":"egg","els":["bug","egg","wind"],"k":"newE29","name":"寄生蜂の巣","col":"#eac37d","desc":"宿主に産み付けた卵が孵化すると、風に乗る追尾虫が2〜3体飛び出す。","visual":"ひび割れた繭から小さな羽のある粘土虫"},
  {"a":"seed","b":"barrier","els":["seed","barrier","grav"],"k":"newE30","name":"翠晶の砦","col":"#a8c895","desc":"植えた植物が敵弾を一定数防ぎ、近くの通常敵を引き寄せる。","visual":"葉と粘土結晶の小さな囲い"},
  {"a":"rang","b":"bomb","els":["rang","bomb","seed"],"k":"newE31","name":"帰路の爆華","col":"#eca8a3","desc":"ブーメランの帰り道に、短時間で爆発する花を数輪残す。行きの軌道で敵を集め、帰りの軌道で攻撃する。","visual":"U字の軌跡と順に開き爆ぜる花"},
  {"a":"poison","b":"thunder","els":["poison","thunder","seed"],"k":"newE32","name":"触媒連鎖","col":"#c6e174","desc":"毒状態の敵が雷を受けると、花から追加の電撃が連鎖する。","visual":"緑の花から枝分かれする黄緑の雷"},
  {"a":"aura","b":"rainbow","els":["aura","rainbow","barrier"],"k":"newE33","name":"極光の衣","col":"#b0e6de","desc":"バリアで敵弾を防ぐたび、次のオーラに短時間だけ光の帯が加わる。","visual":"周囲を包むオーロラ色の粘土リボン"},
  {"a":"barrier","b":"quake","els":["barrier","quake","ice"],"k":"newE34","name":"攻防の金剛壁","col":"#add4e7","desc":"バリアで敵弾を防いだ瞬間、前方に短い凍結衝撃波を放つ。","visual":"青い粘土障壁が砕けて白い波が出る"},
  {"a":"rang","b":"mirror","els":["rang","mirror","rainbow"],"k":"newE35","name":"反射の輪舞","col":"#dbb7ed","desc":"壁で反射するたび、帰り道の残光が強くなる。最大3回分。","visual":"曲線状の鏡面光と虹の帯"},
  {"a":"wave","b":"mirror","els":["wave","mirror","moon"],"k":"newE36","name":"水鏡の幻波","col":"#9dd8e9","desc":"波が壁に当たると、同じ反射角で月光の波がもう一本返る。","visual":"実波と淡い月光の反射波を区別"},
  {"a":"bolt","b":"deflect","els":["bolt","deflect","mirror"],"k":"newE37","name":"磁気雷門","col":"#ead17f","desc":"敵弾を吸収して電荷を溜める。3発分を溜めると、次の雷槌の命中時に追加で1回落雷する。","visual":"磁気の門から雷槌が降る"},
  {"a":"chain","b":"resonance","els":["chain","resonance","poison"],"k":"newE38","name":"共鳴の呪鎖","col":"#adbe80","desc":"同じ鎖で結んだ敵の片方が受けたダメージの一部が相手へ伝わる。相互伝播は1回だけ。","visual":"毒色の鎖が連動して光る"},
  {"a":"sat","b":"star","els":["sat","star","resonance"],"k":"newE39","name":"星の軌道共鳴","col":"#ecc574","desc":"衛星が敵に命中した周を終えると、別の玉の再装填が0.65秒短くなる。","visual":"星粒が旋回し、次の玉へ光が流れる"},
  {"a":"chain","b":"thunder","els":["chain","thunder","star"],"k":"newE40","name":"放電網","col":"#f2d16f","desc":"鎖に電撃を流し、鎖の線上にいる敵にも小さな追撃を与える。","visual":"複数の電気の鎖が交差する"},
  {"a":"thunder","b":"clock","els":["thunder","clock","poison"],"k":"newE41","name":"遠雷の刻印","col":"#b9e1a0","desc":"命中した敵に印を付け、0.72秒後に印の付いた最大6体に一斉に落雷する。毒状態の敵には威力が上がる。","visual":"敵の足元の印と同時落雷の柱"},
  {"a":"rainbow","b":"resonance","els":["rainbow","resonance","mirror"],"k":"newE42","name":"万象変換","col":"#d4b6ee","desc":"消した敵弾を虹の力に変え、次に発射する別の玉1つを強化する。","visual":"虹色に分解された弾が玉へ移動"},
  {"a":"quake","b":"seed","els":["quake","seed","thunder"],"k":"newE43","name":"地脈の雷柱","col":"#debf77","desc":"地割れに沿って雷の柱が順に突き上がる。","visual":"膨らんだ床が割れ、立体的な雷槌状の柱が出現"},
  {"a":"wave","b":"bomb","els":["wave","bomb","clock"],"k":"newE44","name":"超臨界の波","col":"#eebca6","desc":"波が壁に当たると、少し遅れて壁の手前で大爆発が起こる。","visual":"蒸気の粘土渦と膨張する圧力波"},
  {"a":"laser","b":"wind","els":["laser","wind","accel"],"k":"newE45","name":"光圧帆","col":"#a8e9ee","desc":"長い光線が加速しながら敵を前方へ押し流す。","visual":"白い光の帆と細長い気流"},
  {"a":"pierce","b":"comet","els":["pierce","comet","echo"],"k":"newE46","name":"針雨の帰響","col":"#c1bbf0","desc":"貫通した軌道を少し遅れて細い針が追う。","visual":"連続する細長い光の棘"},
  {"a":"rang","b":"fire","els":["rang","fire","comet"],"k":"newE47","name":"余熱回廊","col":"#f89e77","desc":"往復の軌道が重なった場所に炎の床が短時間残る。","visual":"赤い二重の弧と地面に残る光の尾"},
  {"a":"star","b":"poison","els":["star","poison","clock"],"k":"newE48","name":"星蝕","col":"#a49ad7","desc":"会心時に星印を残す。0.72秒後、印の敵と周囲最大3体に蝕みの追加ダメージを2回与える。ボスにも有効。","visual":"黒紫の星印が欠けて緑の粘土片になる"},
  {"a":"quake","b":"ice","els":["quake","ice","echo"],"k":"newE49","name":"空洞の震え","col":"#b1dbeb","desc":"床を凍らせ、時間差で放つ残響波が凍った区間を割りながら広がる。","visual":"青い床に白いひびが走り、氷片が跳ねる"},
  {"a":"wave","b":"echo","els":["wave","echo"],"k":"newE50","name":"流体共鳴","col":"#a9cced","desc":"最初の波と時間差の残響が同じ敵に当たると、強力な二段目が発動する。","visual":"揺れる二重の青い波が合流する"},
  {"a":"blade","b":"star","els":["blade","star","thunder","rainbow","laser"],"k":"newE51","name":"黎明の聖剣","col":"#fff0b3","desc":"斬撃で光を蓄え、最大まで溜まると長い光の刃を三方向へ放つ。","visual":"金色の剣、三本の光の奔流"},
  {"a":"grav","b":"clock","els":["grav","clock","star","moon","mirror"],"k":"newE52","name":"事象の地平線","col":"#9c8ee7","desc":"星と月の時空の井戸が敵弾を捕らえ、限界まで蓄えた光を放つ。","visual":"暗い球と金銀の光輪"},
  {"a":"virus","b":"seed","els":["virus","seed","egg","bug","split"],"k":"newE53","name":"生命の奔流","col":"#a9d28c","desc":"感染した敵を倒すと胞子花が咲く。別の宿主へ卵を移し、追尾虫を最大2体放つ。感染した敵が残っていなければ近くの敵にも感染させる。","visual":"粘土の胞子花と繭"}
);
// 第5弾：2・4・5素材の追加34案。ID87〜120。
EVOS.push(
  {"a":"fire","b":"ice","els":["fire","ice"],"k":"newE54","name":"蒸気機関","col":"#e7cbc0","desc":"凍結と加熱で圧力を溜め、一定量に達すると太い蒸気を噴射する。"},
  {"a":"sat","b":"wind","els":["sat","wind"],"k":"newE55","name":"風車","col":"#8cd7c1","desc":"回転する羽根で敵を押し流し、旋回の外周で追撃。"},
  {"a":"deflect","b":"thunder","els":["deflect","thunder"],"k":"newE56","name":"避雷針","col":"#eed178","desc":"吸収した敵弾を電荷に変え、周囲に放電する。"},
  {"a":"blade","b":"grav","els":["blade","grav"],"k":"newE57","name":"引力断","col":"#ab93d0","desc":"斬撃で敵を軌道へ引き寄せ、戻りの刃も当てる。"},
  {"a":"barrier","b":"mirror","els":["barrier","mirror"],"k":"newE58","name":"反鏡の城","col":"#bfe0e8","desc":"バリアで防いだ敵弾を1発だけ反射して撃ち返す。"},
  {"a":"clock","b":"seal","els":["clock","seal"],"k":"newE59","name":"時の封牢","col":"#9daddd","desc":"敵の詠唱を封じ、敵弾の時間を遅くする小領域。"},
  {"a":"resonance","b":"accel","els":["resonance","accel"],"k":"newE60","name":"共鳴機関","col":"#e8a36d","desc":"反射で速度が上がるほど、別の玉の再発射を短縮。"},
  {"a":"bomb","b":"split","els":["bomb","split"],"k":"newE61","name":"分裂爆雷","col":"#ff9c66","desc":"爆発後に少数の小爆弾が飛び、時間差で爆発。"},
  {"a":"vamp","b":"poison","els":["vamp","poison"],"k":"newE62","name":"毒血","col":"#b88196","desc":"毒が最大まで溜まった敵への吸血で回復増加。"},
  {"a":"sat","b":"moon","els":["sat","moon"],"k":"newE63","name":"月の潮","col":"#afcee8","desc":"周囲を回る衛星の軌道が、月の引力で敵の方へ曲がる。"},
  {"a":"mirror","b":"virus","els":["mirror","virus"],"k":"newE64","name":"反射感染","col":"#a4b883","desc":"消した敵弾が少数の感染胞子に変わる。"},
  {"a":"egg","b":"seed","els":["egg","seed"],"k":"newE65","name":"孵化庭","col":"#acd29c","desc":"寄生先の敵が通った跡に、短時間、花が残る。"},
  {"a":"quake","b":"ice","els":["quake","ice"],"k":"newE66","name":"氷河断層","col":"#baddef","desc":"地割れを冷やし、凍った線に沿って敵を減速させる。"},
  {"a":"rang","b":"echo","els":["rang","echo"],"k":"newE67","name":"逆響のブーメラン","col":"#d1b9e4","desc":"帰りの軌道に残響が少し遅れて発生し、同じ軌道を往復する。"},
  {"a":"tornado","b":"split","els":["tornado","split"],"k":"newE68","name":"双竜巻","col":"#a3e4d2","desc":"竜巻から二つの小竜巻が分かれ、敵を挟み込む。"},
  {"a":"seed","b":"grav","els":["seed","grav"],"k":"newE69","name":"根の罠","col":"#acb783","desc":"咲いた花の周囲に敵を引き寄せ、射撃を集中させる。"},
  {"a":"egg","b":"seal","els":["egg","seal"],"k":"newE70","name":"封魔繭","col":"#ba8aab","desc":"寄生先の新しい攻撃を短時間だけ妨害する。"},
  {"a":"blade","b":"wind","els":["blade","wind"],"k":"newE71","name":"撃砕の風刃","col":"#b8dccf","desc":"吹き飛んだ敵を追う幅広い風の斬撃。"},
  {"a":"grav","b":"clock","els":["grav","clock","mirror","echo"],"k":"newE72","name":"時空反転","col":"#a89cdd","desc":"時空の井戸が吸収した弾を、元の軌道を逆にたどって撃ち返す。"},
  {"a":"laser","b":"fire","els":["laser","fire","poison","star"],"k":"newE73","name":"太陽フレア","col":"#ffc369","desc":"放射熱線の会心で熱を蓄え、一定量に達すると扇状に灼熱の光線を放つ。"},
  {"a":"aura","b":"rainbow","els":["aura","rainbow","barrier","sat"],"k":"newE74","name":"極光の天蓋","col":"#c8abe7","desc":"極光の衣に回転する防御の輪が加わり、敵弾を防ぐと周囲に反撃する。"},
  {"a":"tornado","b":"fire","els":["tornado","fire","ice","thunder"],"k":"newE75","name":"天候機関","col":"#d5bde2","desc":"熱対流の竜巻が吹雪、熱風、落雷を順に繰り出す。"},
  {"a":"blade","b":"grav","els":["blade","grav","moon","clock"],"k":"newE76","name":"月蝕の大鎌","col":"#ac9bc4","desc":"引力断の斬撃を引き寄せ、月光の大鎌が少し遅れて交差する。"},
  {"a":"quake","b":"bomb","els":["quake","bomb","seed","grav"],"k":"newE77","name":"大地の顎","col":"#cfa46a","desc":"爆砕地鳴りの裂け目から根が伸びて敵を集め、床が順番に爆発。"},
  {"a":"mirror","b":"echo","els":["mirror","echo","chain","resonance"],"k":"newE78","name":"双界の弦","col":"#d8c6e7","desc":"量子の残像が同じ反射軌道をたどり、鎖でつないだ敵に時間差で追撃する。"},
  {"a":"bolt","b":"chain","els":["bolt","chain","resonance","thunder"],"k":"newE79","name":"雷神の大槌","col":"#f5d477","desc":"雷神の鎖の雷槌が一斉に落ち、重なった敵に余震の雷撃が起きる。"},
  {"a":"comet","b":"rainbow","els":["comet","rainbow","accel","star"],"k":"newE80","name":"星間航路","col":"#e6ba84","desc":"彗光の軌跡が加速、反射、会心で強化され、交差点の星光が炸裂。"},
  {"a":"seed","b":"ice","els":["seed","ice","fire","wind"],"k":"newE81","name":"四季の庭","col":"#b5d9ba","desc":"氷晶林の花が季節ごとに変わり、氷針、火花、風の種を順に飛ばす。"},
  {"a":"bolt","b":"chain","els":["bolt","chain","resonance","thunder","star"],"k":"newE82","name":"極天雷槌","col":"#ffe599","desc":"雷神の大槌の連撃で力を蓄え、全敵に黄金の雷槌を落とす。交差する地上雷も放つ。"},
  {"a":"laser","b":"fire","els":["laser","fire","poison","star","grav"],"k":"newE83","name":"プロミネンス","col":"#ffb78e","desc":"太陽フレアの光が重力で湾曲し、熱波を放ちながら巨大な弧を描く。"},
  {"a":"grav","b":"clock","els":["grav","clock","mirror","echo","seal"],"k":"newE84","name":"時の迷宮","col":"#9688bf","desc":"時空反転の反撃が折り返し、通過した敵の新たな攻撃を短時間封じる。"},
  {"a":"seed","b":"ice","els":["seed","ice","fire","wind","barrier"],"k":"newE85","name":"世界樹","col":"#b9d396","desc":"四季の庭が各季節の花を同時に育て、攻守の陣地を形成する。"},
  {"a":"resonance","b":"accel","els":["resonance","accel","echo","clock","mirror"],"k":"newE86","name":"永久機関","col":"#dbc1e9","desc":"共鳴機関の残響と反射が循環したときだけ、玉の再装填を早める。"},
  {"a":"sat","b":"star","els":["sat","star","resonance","moon","clock"],"k":"newE87","name":"天体の合奏","col":"#ead1a7","desc":"衛星が敵に命中した周を終えると、複数の玉を同時発射する。"}
);
EVOS.forEach(e => { e.els = e.els || [e.a, e.b]; }); // 材料の属性
// 合成大成功：土台（形）と必須の色。順番はどちらでもよく、余分な1色を足しても消えない。
const JACKPOTS = {
  blizzard: {base:'tornado', colors:['ice','thunder'], name:'白雷の吹雪', desc:'竜巻の3回目の命中で全属性を継ぐ小竜巻1つ（1発射1回）'},
  prism: {base:'laser', colors:['mirror','split'], name:'万華鏡光線', desc:'親レーザーの初命中から、全属性を引き継ぐ小レーザー2本が左右に発生（1発射につき1回）'},
  sanctuary: {base:'aura', colors:['barrier','vamp'], name:'祝福の聖域', desc:'発射時のバリアで敵弾を防ぐとHP +2（1.5秒に1回）'},
  rootquake: {base:'quake', colors:['grav','seed'], name:'根脈の地鳴り', desc:'初命中で近くの敵4体を吸引、5秒間攻撃する種を植える（1発射1回）'},
  wildfire: {base:'wave', colors:['wind','fire'], name:'紅蓮の大波', desc:'初命中地点から2.8マス内の敵弾を最大8発消去（1発射1回）'},
  venom: {base:'sat', colors:['poison','star'], name:'毒星の環', desc:'3回目の命中で周囲の敵4体に毒3つ（1発射1回）'}
};
const RAR = [{k:'common',name:'ノーマル',col:'#a06a3a'},{k:'rare',name:'レア',col:'#4a78c8'},{k:'epic',name:'エピック',col:'#8a44c8'},{k:'legend',name:'レジェンド',col:'#d89a1a'},{k:'curse',name:'カース',col:'#5d7d1c'}];
const pct = v => Math.round(v * 100) + '%';
const STATS = {
  atk:  {name:'こうげき',     img:'fx_fire',   v:[.10,.16,.24,.36], t:v=>`玉の威力 +${pct(v)}`},
  hp:   {name:'たいりょく',   img:'ic_heart',  v:[10,16,24,36],     t:v=>`最大HP +${v}（増加分回復）`},
  spd:  {name:'いどう',       img:'fx_smoke',  v:[.06,.10,.14,.20], t:v=>`移動速度 +${pct(v)}`},
  bspd: {name:'玉のはやさ',   img:'fx_star',   v:[.08,.12,.18,.26], t:v=>`玉の速度 +${pct(v)}`},
  crit: {name:'会心',         img:'fx_thunder',v:[.05,.08,.12,.18], t:v=>`会心率 +${pct(v)}`},
  small:{name:'小玉',         img:'b_moon',    v:[1,2,3,4],         t:v=>`小玉 +${v}`},
  bounce:{name:'はずみ',      img:'fx_dark',   v:[1,2,3,5],         t:v=>`反射回数 +${v}`},
  def:  {name:'ぼうぎょ',     img:'fx_ice',    v:[.05,.08,.12,.18], t:v=>`被ダメージ -${pct(v)}`},
  regen:{name:'ひとやすみ',   img:'fx_heal',   v:[2,4,6,9],         t:v=>`戦闘終了時 HP +${v}`},
  bomb: {name:'ばくだん',     img:'ic_bomb',   v:[1,1,2,3],         t:v=>`戦闘中の爆弾上限 +${v}`, min:1},
};
// 裂け目は取得済み段階ではなく、次に獲得する段階を試す。
const RIFT_TRIALS = [
  {name:'屈折の試練',hp:1.10,bullet:1.30,bounce:2,count:1,interval:10,marks:1,warning:1.5,radius:1.15,damage:8},
  {name:'分光の試練',hp:1.18,bullet:1.40,bounce:3,count:1.10,interval:8,marks:2,warning:1.4,radius:1.2,damage:10},
  {name:'虹の試練',hp:1.25,bullet:1.50,bounce:3,count:1.20,interval:6.5,marks:3,warning:1.3,radius:1.25,damage:12},
];
// 異界の深淵はプリズムの段階試練とは独立した、解放後の任意挑戦。
const ABYSS_RULES = {
  chance:.10, layer2:.40, hpNormal:.85, hpHard:.95,
  interval:8, warning:1.5, duration:1, width:.75, damageNormal:8, damageHard:10,
  resonance:{window:1.8,cooldown:3,base:24,perLevel:4,radius:2,maxTargets:4}
};
// 異界専用の異化個体。通常コース・オーバーワールドの通常敵抽選には混入させない。
const RIFT_ELITES = [
  {id:'rift_molt',name:'殻を追う巨蟹',originId:'l2_waxcrab',originImg:'el_l2_waxcrab',layer:2,hp:1.10,gim:'enrage',pats:['rift_molt','charge','ring'],note:'巨蟹が先に突進し、剥がれた殻が遅れて同じ軌道を追う。'},
  {id:'rift_tide',name:'潮を抱く軟体',originId:'cave_slime',originImg:'el_cave_slime',layer:2,hp:1.08,gim:'phase',pats:['rift_tide','fan5','bouncers'],note:'体液から二列の波弾を時間差で放つ。波の隙間を見極める。'},
  {id:'rift_dune',name:'砂を産む蠍',originId:'desert_scorpion',originImg:'el_desert_scorpion',layer:2,hp:1.14,gim:'front',pats:['rift_dune','slam','fan3'],note:'空へ逆流する砂が足元へ降り注ぐ。砂柱の予告を見て側面へ。'},
  {id:'rift_frost',name:'眠り続ける妖精',originId:'glacier_fairy',originImg:'el_glacier_fairy',layer:2,hp:1.08,gim:'armor',pats:['rift_frost','spiral','warpfan'],note:'左右で時の速さがずれ、異なる速さの氷弾が飛ぶ。'},
  {id:'rift_cinder',name:'熱を喰む花冠',originId:'forest_flower',originImg:'el_forest_flower',layer:3,hp:1.12,gim:'trail',pats:['rift_cinder','beam','ring'],note:'冷たい花弁に熱が滴る。弧を描く光の予告から熱線が開き、熱の跡が残る。'},
  {id:'rift_lens',name:'空を折る巡礼',originId:'l2_compass',originImg:'el_l2_compass',layer:3,hp:1.07,gim:'phase',pats:['rift_lens','warpfan','fan5'],note:'折れた空を通して弾道が曲がる。光の粒の予告を見て、何もない場所へ抜ける。'},
  {id:'rift_stitch',name:'影を縫うもの',originId:'mirror_shadow',originImg:'el_mirror_shadow',layer:3,hp:1.11,gim:'enrage',pats:['rift_stitch','bouncers','charge'],note:'影を走る斜めの射線から、途中で反転する弾が放たれる。'},
  {id:'rift_choir',name:'声だけの群生',originId:'l3_organ',originImg:'el_l3_organ',layer:3,hp:1.13,gim:'armor',pats:['rift_choir','fan5','ring'],note:'複数の喉から響きが遅れて放たれる。輪の隙間と次の声の向きを見る。'},
  {id:'rift_root',name:'空を掴む古木',originId:'forest_treant',originImg:'el_forest_treant',layer:3,hp:1.14,gim:'front',pats:['rift_root','slam','ring'],note:'浮いた根が地面の三点を順番に突き上げる。予告された根の間を抜ける。'},
  {id:'rift_vault',name:'内側を失った宝箱',originId:'cave_mimic',originImg:'el_cave_mimic',layer:2,hp:1.10,gim:'thorns',pats:['rift_vault','lob','fan3'],note:'箱の内側から、左右の波弾が時間差で交差する。'},
  {id:'rift_wrap',name:'ほどけ続ける隊長',originId:'desert_mummy',originImg:'el_desert_mummy',layer:3,hp:1.09,gim:'phase',pats:['rift_wrap','warpfan','fan3'],note:'二列の帯の射線が交互に開く。先に光った列の横から抜ける。'},
  {id:'rift_wolf',name:'霜を辿る狼',originId:'glacier_wolf',originImg:'el_glacier_wolf',layer:2,hp:1.11,gim:'enrage',pats:['rift_wolf','charge','home3'],note:'左右の異なる軌道から氷弾がすれ違う。射線を見て横へ。'},
  {id:'rift_tail',name:'燃え尽きた尾',originId:'volcano_salamander',originImg:'el_volcano_salamander',layer:2,hp:1.10,gim:'trail',pats:['rift_tail','charge','fan3'],note:'尾の残した予告地点が順番に熱を噴く。赤くなる足場から離れよう。'},
  {id:'rift_furnace',name:'息を喰らう番犬',originId:'volcano_hound',originImg:'el_volcano_hound',layer:3,hp:1.14,gim:'enrage',pats:['rift_furnace','fan5','ring'],note:'大きな口元から隙間のある二重の弾幕が広がる。輪の隙間を見つける。'},
  {id:'rift_orbit',name:'軌道を抱くクラゲ',originId:'space_jelly',originImg:'el_space_jelly',layer:2,hp:1.08,gim:'phase',pats:['rift_orbit','spiral','home3'],note:'周囲の浮遊器官が接線方向に弾を放つ。複数の起点の向きを見る。'},
  {id:'rift_mass',name:'重さを抱く巨人',originId:'space_golem',originImg:'el_space_golem',layer:3,hp:1.15,gim:'armor',pats:['rift_mass','slam','fan5'],note:'予告された重力の三点から弾が押し出される。空いた足場へ抜ける。'},
  {id:'rift_jester',name:'笑いを忘れた道化',originId:'mirror_clown',originImg:'el_mirror_clown',layer:2,hp:1.08,gim:'phase',pats:['rift_jester','warpfan','bouncers'],note:'重なった面から角度の違う扇弾が交互に飛ぶ。予告の向きを確かめる。'},
  {id:'rift_reverse',name:'膜の裏で育つもの',originId:'overworld_membrane',originImg:'el_overworld_membrane',layer:2,hp:1.12,gim:'trail',pats:['rift_reverse','lob','ring'],note:'膜の弧から時間差の波弾が外へ流れる。弧の外側の隙間を使う。'},
  {id:'rift_knot',name:'ほどけない因果',originId:'overworld_fate',originImg:'el_overworld_fate',layer:3,hp:1.13,gim:'armor',pats:['rift_knot','beam','fan5'],note:'二つの固定射線が交わり、時間差で弾が走る。交点を離れて隙間へ。'}
].map(e=>({...e,img:'el_'+e.id,riftElite:true}));
// Normal altered creatures are restricted to the optional rift/abyss encounter.
const RIFT_MOBS = [
 ['forest','boar','牙イノシシ','rush','岩のような背を低くして走ってくる。'],
 ['forest','honeybee','蜜吸い蜂','shot','葉脈の翼を震わせ、細かな弾を放つ。'],
 ['cave','lanternmole','ランタンもぐら','rush','灯の残った腹を抱えて近づく。'],
 ['cave','crystalwisp','水晶のひとだま','shot','空洞に残る水晶から弾を放つ。'],
 ['desert','dunehopper','砂丘とび','rush','乾いた葉のような耳を揺らし跳び寄る。'],
 ['desert','jarmage','つぼの魔法使い','shot','重なった器の隙間から弾を放つ。'],
 ['glacier','aurorafish','オーロラ魚','shot','色を失ったひれをなびかせ弾を放つ。'],
 ['glacier','icebuilder','氷の大工','rush','氷のかけらを握りゆっくり迫る。'],
 ['volcano','smokebird','けむり鳥','shot','空洞の翼と筒から弾を放つ。'],
 ['volcano','lavaeel','溶岩ウナギ','rush','冷えた体をしならせて近づく。'],
 ['space','robotmedic','おくすりロボ','rush','かつての道具を巻き込んで移動する。'],
 ['space','nebulaslug','星雲なめくじ','shot','渦巻く殻から小さな弾が飛ぶ。'],
 ['mirror','reflectkid','うつしっ子','rush','重なる輪郭のまま近づいてくる。'],
 ['mirror','glasssmith','ガラス職人','shot','欠けた器の先から弾を放つ。'],
].map(([course,origin,name,role,note])=>({course,origin,originImg:'en_'+course+'_'+origin,id:course+'_'+origin,img:'en_rift_'+course+'_'+origin,name,role,note:note+(role==='shot'?(origin==='smokebird'?'光の予告に沿って1発の弾を放つ。':'光の予告に沿って2発の弾を放つ。')+'予告された向きから横へ離れよう。':'近づいて接触するとダメージを受ける。囲まれないよう移動しよう。')}));
const RIFT_SWARM_RULES={rift:{cap:7,min:8,max:16},abyss:{cap:9,min:14,max:21}};
const riftElitePool = layer => RIFT_ELITES.filter(e=>e.layer===(layer>=3?3:2));
// 新規マップは専用ペアだけ。保存済みの従来ペアは本人が選んだ戦闘として維持する。
const ABYSS_PAIRS = {
  2:[['rift_molt','rift_tide'],['rift_dune','rift_frost']],
  3:[['rift_cinder','rift_lens'],['rift_stitch','rift_choir']]
};
// 同じコースを一度攻略したときに解放される二つの異化個体。混成ペアも抽選対象。
const RIFT_ORIGIN_PAIRS = {
  forest:['rift_cinder','rift_root'],cave:['rift_tide','rift_vault'],desert:['rift_dune','rift_wrap'],
  glacier:['rift_frost','rift_wolf'],volcano:['rift_tail','rift_furnace'],space:['rift_orbit','rift_mass'],
  mirror:['rift_stitch','rift_jester'],overworld:['rift_reverse','rift_knot']
};
const LEGACY_ABYSS_PAIRS = {
  2:[['l2_bell','l2_lantern'],['l2_waxcrab','l2_compass']],
  3:[['l3_chainbeast','l3_organ'],['l3_hands','l3_door']]
};
const PRISM_EFFECTS = [
  {name:'屈折',cooldown:10,desc:'敵弾の命中を1発無効化（10秒に1回）'},
  {name:'分光',cooldown:2.5,damage:18,radius:4,desc:'本体玉の命中時、基礎18の追撃＋生存敵へ元の形・属性を継ぐ小玉1つ（2.5秒に1回。小玉は4マス以内の別の敵を優先）'},
  {name:'虹の反撃',threshold:.35,heal:12,inv:1.5,desc:'被弾後HP35%以下で基礎HP12回復・1.5秒無敵・全ての本体玉を即再装填（1戦1回。致死時は発動せず、回復補正あり）'},
];
const ARTS = {
  boots: {name:'羽のブーツ',   img:'ar_boots',  r:1, desc:'移動速度 +20%'},
  heart: {name:'大きなハート', img:'ar_heart',  r:1, desc:'最大HP +25（増加分回復）'},
  shield:{name:'まもりの盾',   img:'ar_shield', r:2, desc:'各戦闘の初回被弾を無効化'},
  key:   {name:'金のカギ',     img:'ar_key',    r:1, desc:'宝箱から2つ選べる'},
  book:  {name:'星の魔導書',   img:'ar_book',   r:2, desc:'レア度の高いカードの出現率上昇'},
  glass: {name:'砂時計',       img:'ar_glass',  r:2, desc:'敵弾の速度 -20%'},
  coin:  {name:'幸運のコイン', img:'ar_coin',   r:1, desc:'獲得金貨 +50%'},
  charm: {name:'月のお守り',   img:'ar_moon',   r:3, desc:'力尽きると最大HP60%で復活・敵弾消去（1回限り）'},
  potion:{name:'赤い小びん',   img:'ic_potion', r:1, desc:'戦闘終了時 HP +6'},
  scroll:{name:'合成の巻物',   img:'ic_scroll', r:2, desc:'Lv1から合成可能'},
  pouch: {name:'拡張のポーチ', img:'ar_pouch', r:2, desc:'玉の枠 +1・獲得する玉のLv +1'},
  bag:   {name:'旅人の大かばん', img:'ar_bag', r:3, desc:'玉の枠 +2。好きなLv3の玉を2つ獲得'},
  // 第2弾（注文書の30個）。レア度は仮
  first:  {name:'先手の羽根',     img:'ar_first', r:1, desc:'各戦闘で、主玉の最初の3回の命中が会心'},
  backw:  {name:'背水のお守り',   img:'ar_backw', r:2, desc:'HP50%以下で威力 +40%'},
  neck:   {name:'ボスの首飾り',   img:'ar_neck', r:2, desc:'ボス戦開始時にHP全回復'},
  ribbon: {name:'長いリボン',     img:'ar_ribbon', r:1, desc:'コンボ維持時間 +1.5秒'},
  tree:   {name:'金のなる木',     img:'ar_tree', r:1, desc:'戦闘終了時に金貨 +8'},
  ticket: {name:'割引券',         img:'ar_ticket', r:1, desc:'ショップの価格 -25%'},
  egg:    {name:'ふしぎな卵',     img:'ar_egg', r:2, desc:'3戦ごとに玉1つのLv +1'},
  clock:  {name:'止まった時計',   img:'ar_clock', r:2, desc:'戦闘開始時、敵を3秒間停止'},
  spike:  {name:'とげの鎧',       img:'ar_spike', r:1, desc:'衝突した敵に威力に応じた反撃（基礎25）'},
  iron:   {name:'鉄の心臓',       img:'ar_iron', r:1, desc:'最大HP +20・移動速度 -5%'},
  bombbag:{name:'予備の爆弾袋',   img:'ar_bombbag', r:1, desc:'爆弾 +1'},
  powder: {name:'火薬の指輪',     img:'ar_powder', r:2, desc:'爆弾の爆発範囲拡大'},
  /* 2026-12-27 爆弾ビルド（春さん）。絵: ti-yo 第10弾。数字は仮 */
  fuse:   {name:'長い導火線',     img:'ar_fuse', r:1, desc:'爆弾の補充に必要な撃破数・コンボ数を減らす'},
  keg:    {name:'火薬だる',       img:'ar_keg', r:2, desc:'爆弾の威力 +60%・爆発範囲 +15%'},
  shrap:  {name:'はじける破片',   img:'ar_shrap', r:2, desc:'爆発時、8方向に玉を放つ'},
  twin:   {name:'ふたごの火種',   img:'ar_twin', r:3, desc:'爆発の0.5秒後、威力75%・範囲80%の追加爆発'},
  fang:   {name:'狩人の牙',       img:'ar_fang', r:1, desc:'5体撃破ごとにHP +2'},
  orb:    {name:'水晶玉',         img:'ar_orb', r:1, desc:'会心率 +10%'},
  moon2:  {name:'二つ目の月',     img:'ar_moon2', r:1, desc:'小玉 +1'},
  spring: {name:'ばね',           img:'ar_spring', r:1, desc:'反射回数 +2'},
  tseed:  {name:'雷の種',         img:'ar_tseed', r:2, desc:'3回命中するたびに電撃'},
  drum:   {name:'戦の太鼓',       img:'ar_drum', r:2, desc:'戦闘開始後10秒間、威力 +50%'},
  tmap:   {name:'宝の地図',       img:'ar_tmap', r:2, desc:'宝箱から選べる数 +1'},
  purse:  {name:'欲ばりの財布',   img:'ar_purse', r:2, desc:'所持金100ごとに威力 +5%'},
  mshield:{name:'鏡の盾',         img:'ar_mshield', r:3, desc:'3秒ごとに近くの敵弾を最大2発反射'},
  shard:  {name:'星のかけら',     img:'ar_shard', r:2, desc:'レア以上の報酬出現率上昇'},
  pot:    {name:'錬金術の釜',     img:'ar_pot', r:2, desc:'合成時に最大HP +3'},
  whet:   {name:'魔法の砥石',     img:'ar_whet', r:2, desc:'休憩時の玉強化 Lv +2'},
  hmark:  {name:'狩人の印',       img:'ar_hmark', r:3, desc:'通常エリートの宝に未所持のレジェンド1つが必ず出現（未所持品が残っている場合）'},
  forbid: {name:'禁呪の眼の手',   img:'ar_forbid', r:3, sp:true, desc:'8秒ごとに近くの敵3体を呪いの光で攻撃（玉の威力×3）'}, /* 禁呪の放浪者を倒したときだけ（店や宝箱には出ない）。2026-12-27 春さん */
  rift_prism: {name:'異界のプリズム', img:'ar_rift_prism', r:3, sp:true, desc:'裂け目の試練で獲得・強化（最大3段階）。1段階につき威力 +15%・反射回数 +1。段階1：'+PRISM_EFFECTS[0].desc+'。段階2・3の特殊効果は次の試練で確認でき、効果はすべて累積する。'},
  abyss_core: {name:'深淵の共鳴核',img:'ar_abyss_core',r:3,sp:true,desc:`異なる形の本体玉が${ABYSS_RULES.resonance.window}秒以内に同じ敵に命中すると、周囲の敵最大${ABYSS_RULES.resonance.maxTargets}体へ基礎${ABYSS_RULES.resonance.base}＋発動玉Lv×${ABYSS_RULES.resonance.perLevel}の脈動。発動は${ABYSS_RULES.resonance.cooldown}秒に1回。`},
  gear:   {name:'時計仕掛けの歯車', img:'ar_gear', r:2, desc:'10発撃つごとに次の玉の威力2倍'},
  scythe: {name:'死神の鎌',       img:'ar_scythe', r:3, desc:'HP10%以下の敵を即座に撃破'},
  bells:  {name:'双子の鈴',       img:'ar_bells', r:3, desc:'主玉発射時、30%で同じ玉を追加発射'},
  journal:{name:'冒険者の手帳',   img:'ar_journal', r:1, desc:'新しい玉を獲得するたびHP +5'},
  copybox:{name:'複製の小箱', img:'ar_copybox', r:3, unlock:'ultimate', desc:'エリート・途中ボスの玉素材 +1。精鋭の世界も有効。最終・裂け目・オーバーワールド第3層ボスは対象外。'},
};
// アイテムの薬（Muse の調査から。2026-12-26 春さんの判断で作る。数値は仮）
// 薬は、使うまで何の薬か分からない（未鑑定）。色と中身の組み合わせは、冒険ごとに変わる。飲むか投げるかで効き方がちがう
const POTIONS = {
  heal:    {name:'回復の薬', drink:'HPを30%回復',              thr:'着弾点に回復の泉を5秒間作る'},
  power:   {name:'力の薬',   drink:'15秒間、玉の威力 +60%',       thr:'着弾点で範囲爆発'},
  haste:   {name:'速さの薬', drink:'15秒間、移動速度 +35%・発射する丸い玉の速度 +30%', thr:'着弾範囲の敵を減速'},
  ice:     {name:'氷の薬',   drink:'8秒間、被ダメージ50%軽減', thr:'着弾範囲の敵を凍結'},
  poison:  {name:'毒の薬',   drink:'HP -12',          thr:'着弾点に毒霧を残す'},
  thunder: {name:'雷の薬',   drink:'10秒間、命中ごとに電撃',    thr:'着弾点から周囲の敵に電撃が連鎖'},
  fire:    {name:'炎の薬',   drink:'10秒間、すべての玉に燃焼効果',  thr:'着弾点を6秒間燃焼させる'},
  magnet:  {name:'磁石の薬', drink:'10秒間、玉が追尾', thr:'周囲の敵を着弾点に引き寄せる'},
  mist:    {name:'霧の薬',   drink:'4秒間、姿を消して無敵', thr:'着弾範囲の敵の射撃を6秒封印'},
  giant:   {name:'巨人の薬', drink:'12秒間、玉が大きく重くなる',  thr:'着弾範囲の敵を縮小・HP -25%'},
};
// アイテム（2026-12-26 春さんの決定で「消耗品」から改名し、約50種に）。持てるのは3つ。数値は仮
// kind: potion=薬（使うまで分からない、飲む／投げる） battle=戦闘アイテム（押すとすぐ効く） map=マップで使う passive=持っているだけで効く
// grp: 図鑑の分け方。dark=不穏な品（強いが代償がある）
const ITEMS = {
  ...Object.fromEntries(Object.keys(POTIONS).map(k => [k, {kind:'potion', grp:'薬'}])),
  smoke:   {kind:'battle', grp:'戦闘アイテム', name:'けむり玉',     desc:'4秒間、敵弾の狙いを逸らす'},
  ward:    {kind:'battle', grp:'戦闘アイテム', name:'まもりの札',   desc:'被ダメージを2回無効化'},
  sand:    {kind:'battle', grp:'戦闘アイテム', name:'止まり砂',     desc:'敵と敵弾を2秒間停止'},
  shardi:  {kind:'battle', grp:'戦闘アイテム', name:'鏡のかけら',   desc:'敵弾をすべて消し、最大24発を反撃玉に変える'},
  springs: {kind:'battle', grp:'戦闘アイテム', name:'ばね靴',       desc:'10秒間、回避の待ち時間なし・無敵時間延長'},
  whistle: {kind:'battle', grp:'戦闘アイテム', name:'呼び笛',       desc:'戦闘中、小玉 +4'},
  barrel:  {kind:'battle', grp:'戦闘アイテム', name:'火薬だる',     desc:'設置2秒後に爆弾より広く爆発（爆弾消費なし）'},
  pinseed: {kind:'battle', grp:'戦闘アイテム', name:'くす玉の種',   desc:'くす玉を最大3つ召喚。壊すと小玉を放つ'},
  caltrop: {kind:'battle', grp:'戦闘アイテム', name:'まきびし',     desc:'周囲にまきびしを8秒間設置。踏んだ敵にダメージと減速'},
  rod:     {kind:'battle', grp:'戦闘アイテム', name:'雷のくい',     desc:'足元に設置し、8秒間近くの敵に落雷'},
  sprout:  {kind:'battle', grp:'戦闘アイテム', name:'花の苗',       desc:'周囲に射撃する花3つを召喚'},
  rage:    {kind:'battle', grp:'戦闘アイテム', name:'怒りの面',     desc:'HP -10。10秒間、玉の威力2倍'},
  soulb:   {kind:'battle', grp:'戦闘アイテム', name:'魂吸いの鈴',   desc:'10秒間、敵を倒すたびにHP +3'},
  chain:   {kind:'battle', grp:'戦闘アイテム', name:'重りの鎖',     desc:'ボス・エリートを3秒間拘束'},
  seal:    {kind:'battle', grp:'戦闘アイテム', name:'封じの呪符',   desc:'8秒間、ボス・エリートのギミックを封じる'},
  scope:   {kind:'battle', grp:'戦闘アイテム', name:'ねらいの眼鏡', desc:'10秒間、通常なら会心にならない命中も50%で会心'},
  quick:   {kind:'battle', grp:'戦闘アイテム', name:'つばめの羽',   desc:'10秒間、発射から1秒を過ぎた丸い玉を早く帰還させる'},
  stars:   {kind:'battle', grp:'戦闘アイテム', name:'星の砂',       desc:'画面内の敵へ合計12個の星を降らせる'},
  decoy:   {kind:'battle', grp:'戦闘アイテム', name:'身代わり人形', desc:'設置した人形に8秒間、敵弾を誘導'},
  feather: {kind:'passive', grp:'戦闘アイテム', name:'よみがえりの羽', desc:'所持中に力尽きると最大HP30%で復活（1回限り、使用後消滅）'},
  loupe:   {kind:'map', grp:'探索とお金', name:'鑑定のルーペ', desc:'所持中の薬を全て鑑定'},
  cat:     {kind:'map', grp:'探索とお金', name:'まねき猫',     desc:'次のショップで全品半額'},
  ckey:    {kind:'map', grp:'探索とお金', name:'宝箱のかぎ',   desc:'宝箱からアーティファクト1つを獲得'},
  amulet:  {kind:'map', grp:'探索とお金', name:'旅のお守り',   desc:'次の戦闘中、被ダメージ50%軽減'},
  whet2:   {kind:'map', grp:'探索とお金', name:'小さな砥石',   desc:'玉1つのLv +1'},
  morph:   {kind:'map', grp:'探索とお金', name:'へんげの粉',   desc:'基本玉1つを未所持の基本玉に変える（Lv維持）'},
  reroll:  {kind:'map', grp:'探索とお金', name:'引き直しの札', desc:'次の報酬カードを1回引き直す'},
  goldbag: {kind:'map', grp:'探索とお金', name:'金貨のふくろ', desc:'金貨50枚に交換'},
  oldmap:  {kind:'map', grp:'探索とお金', name:'古い地図',     desc:'次の宝箱の中身 +1'},
  candle:  {kind:'map', grp:'探索とお金', name:'祈りのろうそく', desc:'カース1つを解除'},
  fruit:   {kind:'map', grp:'探索とお金', name:'命の木の実',   desc:'最大HP +8'},
  pot:     {kind:'map', grp:'組み合わせ', name:'合成の壺',     desc:'薬2つを合成して両方の効果を持つ薬に（1回限り）'},
  mix:     {kind:'potion', grp:'組み合わせ', name:'まぜた薬', desc:'合成の壺で作る薬。2種類の効果が同時発動'},
  catal:   {kind:'battle', grp:'組み合わせ', name:'属性の触媒',   desc:'10秒間、属性反応の再発動待ち時間なし・反応した命中の威力1.5倍'},
  fusec:   {kind:'map',    grp:'組み合わせ', name:'合成の触媒',   desc:'次の合成結果のLv +1'},
  rain:    {kind:'battle', grp:'組み合わせ', name:'雨雲',         desc:'周囲の敵を濡らす（雷で感電）'},
  oil:     {kind:'battle', grp:'組み合わせ', name:'油のつぼ',     desc:'周囲の敵に油を付与（炎で引火・爆発）'},
  incense: {kind:'battle', grp:'組み合わせ', name:'毒の香',       desc:'10秒間、命中時に毒2つ付与'},
  twin:    {kind:'battle', grp:'組み合わせ', name:'写し身の札',   desc:'戦闘中、最も強い玉を1つ複製'},
  fuse:    {kind:'battle', grp:'組み合わせ', name:'ボムの芯',     desc:'戦闘中、爆弾 +2'},
  // 不穏な品: 灰の世界から流れついた、力と代償の品
  ashcup:  {kind:'battle', grp:'不穏な品', dark:true, name:'灰の聖杯',   desc:'現在HP半減、戦闘中の玉の威力 +60%'},
  bonebell:{kind:'battle', grp:'不穏な品', dark:true, name:'骨の鈴',     desc:'通常敵のHP半減、ボス・エリートは怒り状態'},
  eyejar:  {kind:'map',    grp:'不穏な品', dark:true, name:'目玉の瓶',   desc:'カース1つを受け、レジェンドカード1枚獲得'},
  hollow:  {kind:'battle', grp:'不穏な品', dark:true, name:'虚ろの仮面', desc:'8秒間、姿を消して敵の狙いを外す（終了時HP -8）'},
  bloodink:{kind:'map',    grp:'不穏な品', dark:true, name:'血のインク', desc:'最大HP -10。玉1つのLv +2'},
  emberh:  {kind:'battle', grp:'不穏な品', dark:true, name:'残り火の心臓', desc:'HP10%以下で使用可。HP50%まで回復・5秒間無敵'},
  rare_gate_key:{kind:'passive',grp:'特別な鍵',special:true,img:'rare_gate_key',name:'異端の鍵',desc:'第3層で4つの門から稀少ボスを選んで挑戦。相手を確定すると消費する。通常のアイテム枠とは別。'},
};
for (const [k, q] of Object.entries(POTIONS)) Object.assign(ITEMS[k], q);
const PCOLS = [['赤い薬', '#e05a5a', '赤'], ['青い薬', '#5a8ae0', '青'], ['緑の薬', '#5ac06a', '緑'], ['黄色い薬', '#e0c040', '黄'], ['紫の薬', '#a05ae0', '紫'], ['白い薬', '#d8d8e0', '白'], ['だいだい色の薬', '#f0903a', '橙'], ['桃色の薬', '#f29ac8', '桃'], ['水色の薬', '#7ad8e8', '水'], ['黒い薬', '#4a4458', '黒']];
const ITEM_MAX = 3; // 持てるアイテムの数
// 合成の壺: 薬を2つ入れると、両方の効き目をもつ「まぜた薬」になる（使いきり）
const POT = {name:'合成の壺', desc:'薬2つを合成して両方の効果を持つ薬に（1回限り）'};
// 爆弾（通常8個＋レジェンド専用メテオ）。エピック以上の報酬で出る。持てるのは1種類で、新しく取ると入れかわる（仮の決まり）
const BOMBS = {
  ice:      {name:'氷の爆弾',     desc:'爆発範囲の敵を凍結'},
  thunder:  {name:'雷の爆弾',     desc:'爆発後、周囲の敵に電撃が連鎖'},
  poison:   {name:'毒の霧',       desc:'爆発後、一定時間毒霧を残す'},
  hole:     {name:'ブラックホール', desc:'敵を吸引して爆発'},
  sand:     {name:'時の砂時計',   desc:'敵と敵弾を3秒間停止'},
  flower:   {name:'癒しの花',     desc:'爆発せず、HPを回復'},
  firework: {name:'花火',         desc:'小さな爆発が連続して起こる'},
  barrier:  {name:'鏡の結界',     desc:'一定時間、敵弾を反射する結界を張る'},
  meteor_legend: {name:'メテオ', desc:'約8秒間、フィールド全域に隕石が降り、着弾範囲に連続ダメージ', r:3},
  /* キャラの初めの爆弾（報酬やお店には出ない。専用絵） */
  starf:    {name:'星花',         desc:'通常より広範囲に爆発', ch: true},
  stitch:   {name:'影縫い',       desc:'爆発範囲の敵を影で短時間拘束', ch: true},
  meteor:   {name:'流星',         desc:'周囲の敵に6個の星を降らせる', ch: true},
  root:     {name:'根の檻',       desc:'爆発範囲の敵を根で短時間拘束', ch: true},
  rainbow_flash:{name:'虹の閃き',desc:'爆発後、七色の光弾を7発放つ。近くの敵を追い、敵か壁に当たると消える', ch:true},
  seal:     {name:'呪印',         desc:'カースの所持数に応じて威力上昇（最大5つ分）', ch: true},
};
const initialBomb=(id,mode='power')=>id==='ion'&&mode==='normal'?'rainbow_flash':CHARS.find(c=>c.id===id)?.bomb;
const bombImg = k => 'bo_' + k; // 全種類を専用の置き物・図鑑・カードの同一アセットで描く
// カース: 高難易度の報酬だけに出る。強い効果 good と、引き換えの bad。1つのランで同じものは1回だけ
const CURSE_TUNING = {blood:{per:1,cap:12},hunger:{per:2,cap:16,cost:10},star:{enemyHp:1.45,critDamage:3},frenzy:{reload:.75},greed:{gold:1.75},oath:{luck:.9}};
const CURSES = {
  heart: {name:'こわれた心', good:'玉の基礎威力 +35%', bad:'最大HP -40'},
  chain: {name:'重い鎖', good:'小玉 +2', bad:'移動速度 -28%'},
  eye: {name:'見つめる目', good:'会心率 +12%', bad:'被ダメージ +40%（防御補正 -40pt）'},
  crown: {name:'いばらの冠', good:'玉の基礎威力 +20%・玉の速度 +10%', bad:'戦闘開始時 HP -12（最低1）'},
  flame: {name:'黒い炎', good:'全ての玉に弱い燃焼効果を付与・基礎威力 +10%', bad:'休憩・回復薬等の回復量75%減少（固定回復は対象外）'},
  star: {name:'堕ちた星', good:'取得時、持っている玉すべて Lv +1・会心ダメージ2倍→3倍', bad:'全ての敵のHP +45%'},
  blood: {name:'血のしずく', good:'敵撃破時 HP +1（子分を除く・1戦最大12）', bad:'最大HP -30'},
  mirror:{name:'ゆがんだ鏡', good:'反射回数 +3・玉の速度 +10%', bad:'敵弾の速度 +60%'},
  hunger: {grp:'体と回復',name:'飢えた玉',good:'敵を倒すとHP +2（子分を除く・1戦最大16。HPが減っていれば6体目から開始時の消費分を上回る）',bad:'戦闘開始時 HP -10（最低1）'},
  shackle:{grp:'玉',name:'枷の玉',good:'玉の基礎威力 +30%',bad:'玉の合成不可（進化カードは獲得可能）'},
  frenzy:{grp:'玉',name:'狂える星',good:'玉の速度 +25%・自動再装填の待ち時間25%短縮',bad:'反射回数 -5（最低2）'},
  ghost:{grp:'動きと守り',name:'亡霊のしるし',good:'回避の待ち時間0.75秒→0.55秒・無敵時間0.36秒→0.44秒',bad:'敵弾の速度 +50%'},
  thorn:{grp:'動きと守り',name:'茨の契約',good:'被弾時、一番近い敵に受けたダメージの1.5倍を返す',bad:'アイテム所持上限1（現在の所持品は消えない）'},
  swarm:{grp:'敵',name:'群れの呪い',good:'通常敵撃破時 金貨 +1',bad:'通常戦の敵数 +60%・通常敵HP +20%'},
  wrath:{grp:'敵',name:'怒りの残り火',good:'エリート・途中ボスの獲得金貨 +50%',bad:'エリート・ボスのHP +20%・開幕から怒り状態（移動速度も+30%）'},
  hunted:{grp:'敵',name:'狩られる者',good:'宝箱からの選択数 +1',bad:'第2層以降の戦闘勝利時、所持金の20%を失う／通常戦に追加で盗っ人2体（異端者・裂け目戦を除く）'},
  lamp:{grp:'時と闇',name:'消えかけの灯',good:'玉の基礎威力 +15%',bad:'危険床の予告時間半減（0.35秒以下はそのまま）・危険床の威力 +25%'},
  sand:{grp:'時と闇',name:'砕けた砂時計',good:'玉の基礎威力 +20%',bad:'戦闘45秒経過後、0.5秒ごとにHP -1（最低1）'},
  night:{grp:'時と闇',name:'長い夜',good:'会心率 +12%',bad:'周囲が暗くなり、視界が狭まる／被ダメージ +15%（防御補正 -15pt）'},
  mask:{grp:'時と闇',name:'白い仮面',good:'エリートのギミックを無効化',bad:'最大HP -12・ボスの必殺技が3回に増加'},
  greed:{grp:'灰の契約',name:'欲深き指輪',good:'戦闘報酬の金貨 +75%',bad:'休憩で回復不可・ショップの価格 +30%（玉強化は可能）'},
  oath:{grp:'灰の契約',name:'灰の誓い',good:'レア抽選の運 +0.9（エピック・レジェンドなどの出現率上昇）',bad:'戦闘勝利ごとに最大HP -4（30以下では減少しない）'},
  echo:{grp:'灰の契約',name:'反響する爆弾',good:'爆弾の威力 +40%',bad:'爆弾使用時に敵弾を消去できず、HP -3（最低1）'}
};
for (const [k, q] of Object.entries(CURSES)) { q.grp = q.grp || {heart:'体と回復', blood:'体と回復', chain:'動きと守り', eye:'動きと守り', crown:'敵', flame:'玉', star:'敵', mirror:'玉'}[k]; q.img = q.img || (['heart','chain','eye','crown','flame','star','blood','mirror'].includes(k) ? 'cu_' + k : 'fx_dark'); q.tmp = q.img === 'fx_dark'; } // 新しいカースの絵は届くまで仮
// 高難易度限定の上位契約。カースとは別枠（所持・抽選・図鑑も別）。取得は任意・その冒険中は解除不可。
const HEXES = {
  hollow:    {name:'虚ろな聖杯', img:'hx_hollow', good:'玉の基礎威力 +45%', bad:'回復倍率35%（休憩・回復薬など。吸血など固定回復は対象外）', inv:'回復倍率125%'},
  hourglass: {name:'逆流の砂時計', img:'hx_hourglass', good:'反射回数 +3', bad:'玉が戻らない時の自動再装填 3.5秒→7秒（戻った玉はすぐ使える）', inv:'自動再装填 2.5秒'},
  tithe:     {name:'徴税の天秤', img:'hx_tithe', good:'戦闘報酬の金貨 +35%', bad:'ショップの商品・手当ての価格 +60%', inv:'ショップの商品・手当て 20%引き'},
  aftershot: {name:'反響する魔眼', img:'hx_aftershot', good:'会心率 +20%', bad:'敵弾に0.7秒の予告付き追撃2発（全体で2.2秒に1回まで）', inv:'追撃なし・敵弾の速度 -12%'},
  trial:     {name:'審判の仮面', img:'hx_trial', good:'エリート・層ボスの報酬金貨 +45%', bad:'エリート・ボス戦で7秒ごとに予告付き危険床が出現', inv:'危険床追加なし・エリートとボスのHP -10%'},
  scar:      {name:'血刻の坩堝', img:'hx_scar', good:'合成した玉のLv +1', bad:'合成するたび最大HP -4（最低30、既に30未満なら減少なし）', inv:'合成した時 最大HP +2'},
  sacrifice: {name:'生贄の爆心', img:'hx_sacrifice', good:'爆弾の威力 +60%', bad:'爆弾を置くたびHP -6（HP7未満では使用不可）', inv:'爆弾を置くたびHP +3'},
  stride:    {name:'逃亡者の枷', img:'hx_stride', good:'移動速度 +20%', bad:'回避の待ち時間2.5倍', inv:'回避の待ち時間35%短縮'},
};
// 高難易度の強さ（ふつうを1としたときの倍率）
const HARD = {hp:1.55, dmg:1.35, count:1.4, cd:.85, spd:1.1, gold:1.5, luck:.6, curse:.4, curseElite:.65, hex:.6};
// 敵: shot=撃つ rush=近づく
const COURSES = [
  {id:'forest', name:'森',   lv:1, dim:'rgba(16,30,10,.52)',  bg:'#1c2a12', base:'#3a3018', bul:'#a8f05a', hp:1.00, dmg:1.00, shot:{name:'どんぐり魔法使い',pat:'single',cd:2.4}, rush:{name:'落ち葉魔法使い',pat:'chase',spd:1.75}},
  {id:'cave',   name:'洞窟', lv:2, dim:'rgba(14,10,34,.46)', bg:'#191628', base:'#24223a', bul:'#c58aff', hp:1.14, dmg:1.08, shot:{name:'水晶魔法使い',pat:'bounce',cd:2.5},   rush:{name:'結晶フード',pat:'dash',spd:1.6}},
  {id:'desert', name:'砂漠', lv:3, dim:'rgba(66,32,4,.40)',  bg:'#3a2410', base:'#6a4420', bul:'#ffb648', hp:1.0, dmg:.95, shot:{name:'ターバン魔法使い',pat:'fan',cd:2.8},   rush:{name:'三日月の踊り子',pat:'zigzag',spd:2.2}},
  {id:'glacier',name:'氷河', lv:4, dim:'rgba(10,40,98,.56)', bg:'#16304a', base:'#2a5070', bul:'#a8ecff', hp:1.28, dmg:1.18, shot:{name:'雪の魔法使い',pat:'slow',cd:2.4},     rush:{name:'つららフード',pat:'slide',spd:2.3}},
  {id:'volcano',name:'火山', lv:5, dim:'rgba(18,4,2,.64)',   bg:'#200c08', base:'#24120e', bul:'#ff7a3a', hp:1.26, dmg:1.16, shot:{name:'マグマ魔法使い',pat:'burst',cd:2.9},   rush:{name:'黒曜の槍',pat:'boom',spd:2.1}},
  {id:'ruins',name:'海底都市',lv:6,depthNames:['沈んだ街路','水没交通網','崩壊した中枢'],dim:'rgba(8,44,51,.35)',bg:'#122e36',base:'#23434a',bul:'#8cebd2',hp:1.30,dmg:1.17,shot:{name:'灯りを探す潜水魔法使い',pat:'bounce',cd:2.6},rush:{name:'走る鐘殻',pat:'dash',spd:2.15}},
  {id:'space',  name:'混沌宇宙', lv:7,combatLv:6, dim:'rgba(4,4,26,.30)',   bg:'#0c0c22', base:'#1a1a38', bul:'#ff9af0', hp:1.2, dmg:1.21, shot:{name:'惑星魔法使い',pat:'home',cd:2.8},     rush:{name:'星くずフード',pat:'warp',spd:1.9}},
  {id:'mirror', name:'鏡の大迷宮', lv:8,combatLv:7, mirror:true, dim:'rgba(22,50,118,.16)', bg:'#9fb8d8', base:'#7f97bd', bul:'#e6b8ff', hp:1.44, dmg:1.26, fast:1.3, shot:{name:'かけら帽子の魔法使い',pat:'twin',cd:2.6}, rush:{name:'ひび割れの鏡像',pat:'warp',spd:2.0}},
  // 最後の世界では層を跨いだ雑魚や共通ボスの混入を避ける。
  {id:'overworld',name:'オーバーワールド',lv:9,combatLv:8,strictDepth:true,independent:true,depthNames:['混生圏','異相圏','事象圏'],dim:'rgba(11,35,44,.28)',bg:'#102c35',base:'#33373b',bul:'#e4f999',hp:1.65,dmg:1.33,fast:1.3,shot:{name:'晶膜の漂流者',pat:'twin',cd:2.6},rush:{name:'歩く境界線',pat:'warp',spd:2.0}},
];
const ELITES = [
  {id:'knight', name:'石頭の騎士',     pats:['charge','fan3'], hp:1.1, shield:1, gim:'front'},
  {id:'puppet', name:'人形つかい',     pats:['summon','single3'], hp:.9, gim:'guard'},
  {id:'seer',   name:'よみの占星術師', pats:['ring','home3'], hp:.95, gim:'reflect'},
  {id:'gear',   name:'歯車の発明家',   pats:['spiral','fan3'], hp:1, gim:'thorns'},
  {id:'hammer', name:'鉄槌の戦士',     pats:['slam','ring'], hp:1.25, gim:'armor'},
  {id:'shade',  name:'かげぼうし',     pats:['warpfan','home3'], hp:.85, gim:'phase'},
  {id:'mirror', name:'鏡の令嬢',       pats:['bouncers','warpfan'], hp:.9, gim:'reflect'},
  {id:'bomber', name:'爆弾っ子',       pats:['lob','charge'], hp:1, gim:'trail'},
];
// Common elites now belong to exactly one layer; keep the original eight only in L1.
for (const e of ELITES) Object.assign(e, {layer:1, img:'el_'+e.id, hp:+(e.hp*1.10).toFixed(3)});
const ELITE_LAYERS = [
  ELITES,
  [
    {id:'l2_bell', name:'鐘鳴らしの番人', hp:1.14, gim:'armor', gim2:'thorns', pats:['bell_echo','slam','ring'], note:'鐘の響きが時間差で広がる。鎧が開く打ち鳴らしの直後が狙い目。'},
    {id:'l2_lantern', name:'逆さ灯の狩人', hp:1.05, gim:'trail', gim2:'front', pats:['lamp_path','beam','charge'], note:'歩いた跡に火を残し、足場に予告された灯を並べて狩る。'},
    {id:'l2_spindle', name:'糸車の蜘蛛', hp:1.03, gim:'guard', gim2:'regen', pats:['thread_cross','summon','bouncers'], note:'離れた糸の交点を狙い、護衛と跳ね返る糸玉で進路を塞ぐ。'},
    {id:'l2_mask', name:'二面の仮面師', hp:1.02, gim:'reflect', gim2:'thorns', pats:['mask_duet','clones','warpfan'], note:'ふたつの面が交互に弾幕を放つ。分身と反射の切れ目を見極める。'},
    {id:'l2_waxcrab', name:'封蝋の巨蟹', hp:1.19, gim:'front', gim2:'enrage', pats:['seal_press','charge','fan3'], note:'正面は厚い封蝋の盾。鋏で左右を押さえ、逃げ道を狭める。'},
    {id:'l2_candlebird', name:'蝋燭の修道鳥', hp:1.03, gim:'regen', gim2:'trail', pats:['candle_wind','rain','home3'], note:'灯火を羽根のように散らす。追い続けなければ蝋が再生する。'},
    {id:'l2_compass', name:'羅針盤の旅人', hp:1.09, gim:'thorns', gim2:'phase', pats:['compass_rose','spiral','home3'], note:'方位を基準に針を放ち、向きの違う二つの波で追いつめる。'},
    {id:'l2_jarserpent', name:'壺呑みの大蛇', hp:1.10, gim:'enrage', gim2:'front', pats:['jar_burst','lob','pull'], note:'尻尾にも頭を持つ蛇。壺からはね返る破片を吐き、傷つくと動きが速くなる。'},
  ],
  [
    {id:'l3_chapel', name:'歩く小聖堂', hp:1.10, gim:'guard', gims:['guard','armor'], pats:['chapel_chime','summon','prism'], note:'鐘楼が呼び出す子分と二重の守り。十字の光を避け、鎧が開く隙を狙う。'},
    {id:'l3_door', name:'裂け目の妖精', hp:1.07, gim:'phase', gims:['phase','trail'], pats:['door_hunger','warpfan','pull'], note:'羽の両側から迫る裂け目の弾を放つ。姿を消し、跡に呪いの床を残す。'},
    {id:'l3_hourglass', name:'百指の時織師', hp:1.10, gim:'regen', gims:['regen','front'], pats:['sand_count','hundred_fingers','beam'], note:'手から手が生える術師。時間差の砂の輪と交差弾を操る。'},
    {id:'l3_hands', name:'灯眼の浮遊体', hp:1.14, gim:'thorns', gims:['thorns','guard'], pats:['eye_lights','fan5','slam'], note:'周りを浮遊する灯眼がずれた角度で弾を放つ。護衛を壊し、反撃弾を見切る。'},
    {id:'l3_chainbeast', name:'鎖喰らいの魔獣', hp:1.14, gim:'enrage', gims:['enrage','front'], pats:['chain_pounce','charge','ring'], note:'鎖を引くような時間差の突進と弾。前盾を避け、怒りで加速する前に削る。'},
    {id:'l3_raven', name:'黒羽の戴冠者', hp:1.04, gim:'phase', gims:['phase','thorns'], pats:['raven_flock','clones','home3'], note:'黒羽の群れが追尾し、分身も出現する。消える直前と出現直後に注意。'},
    {id:'l3_organ', name:'響きの雲霊', hp:1.15, gim:'armor', gims:['armor','trail'], pats:['organ_chord','beam','bouncers'], note:'雲に浮かぶ管が順番に弾を放つ。危険床を残す。'},
    {id:'l3_sphere', name:'形なき深淵', hp:1.08, gim:'guard', gims:['guard','enrage'], pats:['sphere_orbit','spiral','prism'], note:'形を失った液滴が二方向から巡る。護衛が回り、半分の体力で加速する。'},
  ]
];
for (let i=1;i<ELITE_LAYERS.length;i++) for(const e of ELITE_LAYERS[i]) Object.assign(e,{layer:i+1,img:'el_'+e.id});
// Rare third-layer bosses: one mutually exclusive draw, 1% each (4% total), all courses.
const RARE_BOSS_RATE=.01;
const BOSS_RARE = [
  {id:'l3_exile',name:'首なしの亡命者',img:'el_l3_exile',layer:3,rareBoss:true,hp:1.15,gim:'regen',gims:['regen'],pats:['exile_shed','exile_parry','clones'],sp:{t:'rebirth',name:'終わらない蘇生'},bgm:'rare_exile',note:'空の器は3つ。倒すたび魂が別の器に宿り、武器と速度が変わる。置き弓の矢は鏡で弾ける。ローリングで攻撃をかわし、連打から長槍や大剣に繋ぐ。連撃の直後が好機。'},
  {id:'l3_towerknight',name:'塔に喰われた剣士',img:'el_l3_towerknight',layer:3,rareBoss:true,hp:1.18,gim:'armor',gims:[],pats:['tower_slash','tower_whirl','tower_block','tower_slam','tower_offering'],sp:{t:'demon',name:'悪魔形態'},bgm:'rare_towerknight',note:'剣士とこちらが交互に行動する。こちらの攻撃は7秒間。剣の札を引き、強打・旋風・防御・体当たり・供物を使う。防御は攻撃で削れ、悪魔形態では時間とともに力が増す。'},
  {id:'l3_nighthunter',name:'永夜の狩人',img:'el_l3_nighthunter',layer:3,rareBoss:true,hp:1.14,gim:'enrage',gims:['enrage','trail'],pats:['night_whip','night_cross','night_rain','night_scythe','night_axe','night_wand'],sp:{t:'endless',name:'夜明けなき武器進化'},bgm:'rare_nighthunter',note:'夜を生き延びた果てに死神の役目を引き継いだ狩人。覚醒の札を3枚持ち、倒れるたびに復活し、耐久と攻撃が強くなる。旋回する鎌、鞭、十字架、聖水、斧と魔法の弾幕をくぐり、4度目で完全に倒す。'},
  {id:'l3_storykeeper',name:'木彫りの語り部',img:'el_l3_storykeeper',layer:3,rareBoss:true,hp:1.16,gim:'regen',gims:['regen'],pats:['cabin_prospector','cabin_angler','cabin_trapper','cabin_beasts'],sp:{t:'moontrial',name:'最後の月の試練'},bgm:'rare_storykeeper',note:'カメラで命を写し、獣の札へ閉じ込めた語り部。モグラ男、三つ首のカマキリ、大熊、オオカミを召喚。獣がいる間は本体に攻撃が通らない。三つの仮面で金塊・釣り針・罠を使い分け、最後は月を召喚する。月を倒すまで本体にダメージは通らない。'},
];
const BOSSES = {
  forest: [{name:'森の古木ドルイド', pats:['rain','ring','summon']}, {name:'キノコの王さま', pats:['lob','bouncers','summon']}],
  cave:   [{name:'水晶の大魔導士', pats:['fan5','rain','bouncers']}, {name:'コウモリ伯爵', pats:['warpfan','charge','home3']}],
  desert: [{name:'黄金のファラオ', pats:['beam','ring','summon']}, {name:'砂あらしの主', pats:['spiral','charge','rain']}],
  glacier:[{name:'氷の女王', pats:['ring','rain','fan5']}, {name:'雪だるま大王', pats:['bouncers','slam','summon']}],
  volcano:[{name:'溶岩の角魔王', pats:['slam','rain','fan5']}, {name:'灰と炎の魔法使い', pats:['spiral','lob','home3']}],
  ruins:[{name:'沈没港の吊り手',pats:['fan5','bouncers','ring']},{name:'天測機の番人',pats:['beam','summon','pull']}],
  space:  [{name:'土星の魔女', pats:['ring','beam','home3']}, {name:'ブラックホールの使者', pats:['pull','spiral','warpfan']}],
  mirror: [{name:'？？？', circle:true, pats:['fan5','clones','prism','ring','warpfan']}],
};
const NODES = {battle:'戦闘', elite:'エリート', rest:'休憩', chest:'宝箱', event:'イベント', shop:'ショップ', workshop:'魔法工房', rift:'異界の裂け目', abyss:'異界の深淵', altar:'代償の祭壇', boss:'ボス'};
// 実績: 3段階。段階ごとに per が足される
const ACH = [
  {k:'w_forest', name:'森の葉',     cond:'森をクリア',   need:[1,3,8],  bon:'hp',    per:6,   t:v=>`最大HP +${v}`},
  {k:'w_cave',   name:'洞窟の結晶', cond:'洞窟をクリア', need:[1,3,8],  bon:'atk',   per:.04, t:v=>`玉の威力 +${pct(v)}`},
  {k:'w_desert', name:'砂漠の太陽', cond:'砂漠をクリア', need:[1,3,8],  bon:'gold0', per:20,  t:v=>`初期所持金 +${v}`},
  {k:'w_glacier',name:'氷河の雪',   cond:'氷河をクリア', need:[1,3,8],  bon:'bspd',  per:.04, t:v=>`玉の速度 +${pct(v)}`},
  {k:'w_volcano',name:'火山の炎',   cond:'火山をクリア', need:[1,3,8],  bon:'bpow',  per:.15, t:v=>`爆弾の威力 +${pct(v)}`},
  {k:'w_space',  name:'宇宙の星',   cond:'混沌宇宙をクリア', need:[1,3,8],  bon:'atk',   per:.06, t:v=>`玉の威力 +${pct(v)}`},
  {k:'nodmg',    name:'ハートの盾', cond:'無傷で戦闘に勝つ', need:[3,15,50], bon:'hp', per:5, t:v=>`最大HP +${v}`},
  {k:'bombk',    name:'爆弾名人',   cond:'爆弾で敵を倒す', need:[10,50,200], bon:'bpow', per:.12, t:v=>`爆弾の威力 +${pct(v)}`},
  {k:'fuse',     name:'虹の合成',   cond:'玉を合成する', need:[1,10,30], bon:'crit', per:.02, t:v=>`会心率 +${pct(v)}`},
  {k:'big',      name:'角のドクロ', cond:'エリートかボスを倒す', need:[1,10,40], bon:'atk', per:.03, t:v=>`玉の威力 +${pct(v)}`},
  {k:'chest',    name:'宝の箱',     cond:'宝箱を開ける', need:[3,15,50], bon:'luck', per:.06, t:v=>`レア出現率 +${pct(v)}`},
  {k:'kill',     name:'風のほうき', cond:'敵を倒す',     need:[50,400,2000], bon:'spd', per:.03, t:v=>`移動速度 +${pct(v)}`},
  {k:'rare',     name:'禁呪をしのいだ者', cond:'異端者を撃破', need:[1], bon:'gold0', per:45, t:v=>`はじめのお金 +${v}`},
];
const EVENTS = [
  {id:'fortune', npc:'npc_fortune', name:'旅の占い師', text:'「カードがあなたを呼んでいる。」', ops:[
    {t:'運をためす', s:'50%で70金獲得／50%でHP -10', go:'gamble'}, {t:'カードを1枚引く', s:'30金 → レア以上のカード', cost:30, go:'draw'}, {need:'star', t:'星の玉でカードを照らす', s:'無料：エピック以上のカード', go:'draw2'}, {t:'立ち去る', go:'leave'}]},
  {id:'gear', npc:'npc_gear', name:'歯車の博士', text:'「その玉、少しいじってもいいかね？」', ops:[
    {t:'改造してもらう', s:'玉1つのLv +1・HP -8', hp:8, go:'tune'}, {t:'部品を買う', s:'40金 → 小玉 +2', cost:40, go:'parts'}, {need:'thunder', t:'雷の玉で機械を動かす', s:'玉2つのLv +1', go:'tune2'}, {t:'立ち去る', go:'leave'}]},
  {id:'mirror', npc:'npc_mirror', name:'鏡の少女', text:'「鏡の中では、玉も違う色に見えるの。」', ops:[
    {t:'鏡をのぞく', s:'玉1つを別種に変換・Lv +1', go:'swap'}, {t:'鏡をみがく', s:'HP -12 → 60金', hp:12, go:'polish'}, {need:'moon', t:'月の玉を鏡にうつす', s:'玉1つのLv +2', go:'tune3'}, {t:'立ち去る', go:'leave'}]},
  {id:'ranger', npc:'npc_ranger', name:'地図の案内人', text:'「近道なら知ってる。宝の道もな。」', ops:[
    {t:'近道を教わる', s:'HP +20', go:'heal20'}, {t:'宝のありかを聞く', s:'最大HP -8 → アーティファクト', go:'mapart'}, {need:'fire', t:'炎の玉でたき火をする', s:'HP全回復', go:'fire'}, {t:'立ち去る', go:'leave'}]},
  {id:'stone', npc:null, name:'古い石碑', text:'苔むした石碑が、ぼんやり光っている。', ops:[
    {t:'祈る', s:'最大HP +10', go:'pray'}, {t:'お金を供える', s:'60金 → アーティファクト', cost:60, go:'offer'}, {need:'rainbow', t:'虹の玉をかざす', s:'無料：アーティファクト', go:'offer'}, {t:'立ち去る', go:'leave'}]},
  {id:'tea', npc:'npc_granny', name:'お茶の時間', text:'「あら、いいところに。一杯どう？」', ops:[
    {t:'お茶をもらう', s:'HPを30%回復', go:'tea'}, {t:'毛布をもらう', s:'被ダメージ -6%', go:'blanket'}, {need:'ice', t:'氷の玉でお茶を冷やす', s:'最大HP +15', go:'iced'}, {t:'立ち去る', go:'leave'}]},
  // 代償つき（Muse の調査から）。力をもらうかわりに、何かを差し出す
  {id:'shrine', npc:null, name:'あやしい祠', text:'古い祠から、低い声がする。「代わりに、何をくれる？」', ops:[
    {t:'体を差し出す', s:'最大HP -12 → 玉1つのLv +2', go:'shrine_hp'}, {t:'のろいを受ける', s:'カース1つ → レア以上のアーティファクト', go:'shrine_cu'}, {need:'poison', t:'毒の玉を供える', s:'カース1つを解除', go:'uncurse'}, {t:'立ち去る', go:'leave'}]},
  {id:'fountain', npc:null, name:'光る泉', text:'すき通った泉が、ゆらゆら光っている。', ops:[
    {t:'金貨を投げる', s:'25金 → HPを50%回復', cost:25, go:'coin'}, {t:'泉の水を飲む', s:'50%で最大HP +8／50%でHP -10', go:'drink'}, {t:'玉をひとつ沈める', s:'玉ひとつを失う → 140金・最大HP +10', go:'sink'}, {t:'立ち去る', go:'leave'}]},
  {id:'altar', npc:null, name:'血の祭壇', text:'赤い石の祭壇。ふれると、玉がざわめく。', ops:[
    {t:'血をささげる', s:'HP -20 → 全ての玉のLv +1', hp:20, go:'blood'}, {t:'玉をひとつささげる', s:'玉ひとつを失う → アーティファクト2つ', go:'sac'}, {need:'bomb', t:'爆弾の玉で祭壇を壊す', s:'100金獲得・爆弾 +1', go:'smash'}, {t:'立ち去る', go:'leave'}]},
  // 深い層だけの、ほの暗いできごと（ダークファンタジー。数値は仮）。layer: その層から出る。hidden: ときどきしか出ない「隠しイベント」
  {id:'bonealtar', npc:null, layer:2, name:'骨の祭壇', text:'白い骨を積んだ祭壇。ろうそくの火が、こちらへ傾いた。', ops:[
    {t:'持ち物をささげる', s:'アイテムひとつを失う → エピック以上のカード', go:'bone_item'}, {t:'命をささげる', s:'HPが1になる → 玉2つのLv +2', go:'bone_life'}, {need:'poison', t:'毒の玉で骨をとかす', s:'不穏な品を1つ獲得', go:'bone_dark'}, {t:'立ち去る', go:'leave'}]},
  {id:'ashaltar', npc:null, layer:3, name:'灰の祭壇', text:'灰が、雪のように降りつもっている。祭壇の上に、冷たい王冠。', ops:[
    {t:'金貨をすべてささげる', s:'50金以上 → アーティファクト2つ', go:'ash_gold'}, {t:'呪いを2つ受ける', s:'カース2つ → レジェンドのカード', go:'ash_curse'}, {need:'fire', t:'炎の玉で灰を燃やす', s:'HP -20 → カースをすべて消す', go:'ash_burn'}, {t:'立ち去る', go:'leave'}]},
  {id:'pilgrim', npc:null, layer:2, hidden:true, name:'灰の巡礼者', text:'顔のない巡礼者が、灯を抱えて座っている。「道は、まだ長い」', ops:[
    {t:'灰をかぶる', s:'カース1つ → 玉1つのLv +2・60金', go:'pil_ash'}, {t:'灯を分けてもらう', s:'25金 → アイテム「灰の聖杯」', cost:25, go:'pil_cup'}, {need:'moon', t:'月の玉で道を照らす', s:'カース1つを解除し、最大HP +6', go:'pil_moon'}, {t:'立ち去る', go:'leave'}]},
  {id:'grave', npc:null, layer:2, hidden:true, name:'眠る騎士の墓', text:'さびた剣が、墓に突き立っている。だれかが、ずっと見張っている気がする。', ops:[
    {t:'墓をあばく', s:'70%でエピック以上のアーティファクト／30%でカース「怒りの残り火」', go:'grave_dig'}, {t:'花を供える', s:'20金 → HPを30%回復・カース1つを解除', cost:20, go:'grave_flower'}, {need:'ice', t:'氷の玉で剣をしずめる', s:'剣をもらう → 玉の威力 +8%', go:'grave_sword'}, {t:'立ち去る', go:'leave'}]},
  {id:'bell', npc:null, layer:3, hidden:true, name:'沈黙の鐘楼', text:'音のしない鐘が、ゆっくり揺れている。鳴らせば、何かが目をさます。', ops:[
    {t:'鐘を鳴らす', s:'最大HP -8 → レジェンドのカード', go:'bell_ring'}, {t:'鐘の下で眠る', s:'HP全回復 → カース1つ', go:'bell_sleep'}, {need:'thunder', t:'雷の玉で鐘を打つ', s:'鐘を砕き、120金獲得・爆弾 +1', go:'bell_break'}, {t:'立ち去る', go:'leave'}]},
];
// 図鑑の説明（絵の名前 → 文）
const NOTE = {
  el_rare_maskbook:'本が開いている間、正面からの攻撃を半減する。技の後、本が閉じる2秒間が弱点。頁の弾は一度だけ戻ってくる。', el_rare_eyemage:'4つの眼が光線を放つ。眼は攻撃で破壊でき、破壊すると8秒間止まる。眼が3つ以上残っていると、術師へのダメージが減る。', sp_wanderer:'出現から10秒間は攻撃しない。その間は逃げ門から離脱できる。先に攻撃すると戦闘開始。大技「禁呪」の後は、しばらく動けない。',
  en_forest_shot:'どんぐりの杖から直線弾を1発ずつ放つ。', en_forest_rush:'落ち葉をまとい、一直線に迫る。',
  en_cave_shot:'壁で反射する水晶弾を放つ。', en_cave_rush:'赤い光の粒で示された方向に急突進する。',
  en_desert_shot:'3方向に弾を放つ。', en_desert_rush:'左右に揺れながら素早く迫る。',
  en_glacier_shot:'命中すると移動速度が落ちる雪弾を放つ。', en_glacier_rush:'氷上を滑るように迫る。急な方向転換は苦手。',
  en_volcano_shot:'3連射。', en_volcano_rush:'撃破時にその場で爆発する。接近注意。',
  en_space_shot:'追尾弾を放つ。', en_space_rush:'光の集まった場所へ瞬間移動する。',
  en_mirror_shot:'左右対称の弾を2発同時に放つ。', en_mirror_rush:'ひび割れた鏡像。すぐそばへ瞬間移動する。',
  el_knight:'正面の攻撃を盾でおよそ半減する。背後が弱点。', el_puppet:'糸を操り、仲間を召喚する。', el_seer:'輪状弾と追尾弾で進路を塞ぐ。', el_gear:'歯車のような螺旋状の連射。',
  el_hammer:'跳躍して鉄槌を振り下ろす。赤く光った床が着地の予告。', el_shade:'輪郭の薄い影。瞬間移動と拡散弾を繰り返す。', el_mirror:'反射弾と瞬間移動を組み合わせる。', el_bomber:'赤く光った床へ爆弾を投げ込む。',
  boss_forest_0:'森の最古の木。地を這う根の魔法で足元を狙う。', boss_forest_1:'胞子で足場を奪い、反射弾と召喚で追い詰める。', boss_cave_0:'水晶を降らせ、反射弾で洞窟を満たす。', boss_cave_1:'瞬間移動と突進を繰り返す夜の伯爵。',
  boss_desert_0:'強大な光線を放つ黄金の王。', boss_desert_1:'渦状弾と突進で砂嵐を起こす。', boss_glacier_0:'全周に氷弾を広げ、敵の移動速度を奪う。', boss_glacier_1:'反射する雪玉を放ち、空から急降下する。',
  boss_volcano_0:'大地を揺るがす跳躍と火の雨。', boss_volcano_1:'灰の渦と追尾する炎を操る。', boss_space_0:'星の輪と光線を操る土星の主。', boss_space_1:'周囲のものを吸い寄せる。',
  en_forest_boar:"大きな牙を向け、一直線に突進する。",
  en_forest_flower:"大きな口から種弾を吐き出す。",
  en_forest_imp:"葉をかぶった小悪魔。群れで迫る。",
  en_forest_treant:"根で歩く大木。硬い体でゆっくり迫る。",
  en_cave_bats:"暗闇から群れで飛来する。",
  en_cave_slime:"撃破すると2体に分裂する。",
  en_cave_mimic:"宝箱に擬態し、床に罠を仕掛ける。",
  en_cave_lizard:"槍を構え、一直線に突進する。",
  en_desert_scorpion:"砂上を疾走し突進する。",
  en_desert_cactus:"棘を発射する。",
  en_desert_mummy:"包帯に包まれた兵士。複数体が一斉に起き上がる。",
  en_desert_worm:"砂に潜む巨大な虫。高い体力を誇る。",
  en_glacier_wolf:"雪を蹴り、一直線に突進する。",
  en_glacier_fairy:"冷気の弾で移動速度を落とす。",
  en_glacier_yeti:"大柄で頑丈。ゆっくり迫る。",
  en_glacier_golem:"氷の盾で正面攻撃を防ぐ。側面と背後が弱点。",
  en_volcano_salamander:"炎をまとい突進する。",
  en_volcano_slime:"撃破すると2体に分裂して飛び散る。",
  en_volcano_imp:"俊敏な小鬼。群れで襲いかかる。",
  en_volcano_hound:"炎の猟犬。執拗に追い詰める。",
  en_space_jelly:"壁を越えて漂うように迫る。",
  en_space_golem:"硬い隕石の集合体。",
  en_space_alien:"追尾する光弾を放つ。",
  en_space_beast:"星でできた獣。急襲してくる。",
  en_mirror_fairy:"鏡面から光弾を放つ。",
  en_mirror_hand:"鏡面で正面の玉を反射する。側面と背後が弱点。",
  en_mirror_shadow:"本物を模した影。群れで迫る。",
  en_mirror_clown:"床に罠を仕掛ける。赤い輪が危険範囲。",
  boss_forest_2_0:"花弁を撒き、蔓の仲間を召喚する。",
  boss_forest_1_1:"星の杖で森を守る魔女。追尾する星と螺旋状の魔法を放つ。",
  boss_forest_2_1:"花の冠を戴く女王。蕾を山なりに投げ、蔓の仲間を召喚する。",
  boss_forest_3_0:"森の奥に眠る古い悪魔。瞬間移動と闇の雨を操る。",
  boss_forest_3_1:"森を見通す王。古い魔導書を開き、正確な魔法で追い詰める。",
  boss_cave_1_1:"宝石の魔力で、反射弾と追尾弾を使い分ける。",
  boss_cave_2_0:"水晶を生やしたゴーレム。跳躍し、大地を揺らす。",
  boss_cave_2_1:"光るスライムの母。子を呼び、反射弾を振りまく。",
  boss_cave_3_1:"音で獲物を探る盲目の竜。強力な光線を吐く。",
  boss_desert_1_0:"星の運行を読み、光輪と星の雨を放つ。",
  boss_desert_1_1:"蛇を従える魔女。渦状弾で包囲する。",
  boss_desert_2_1:"砂漠に君臨する大サソリ。毒弾と突進を繰り返す。",
  boss_desert_3_1:"墓所の番人。ミイラ兵を呼び起こす。",
  boss_glacier_1_1:"吹雪を従える老魔導士。氷弾を降り注がせる。",
  boss_glacier_2_1:"氷の妖精の女王。舞うように弾を広げる。",
  boss_glacier_3_0:"雪男の長老。巨体で大地を揺らす。",
  boss_glacier_3_1:"氷河の奥で眠っていた竜。凍てつく光線を吐く。",
  boss_volcano_1_1:"溶岩炉で魔具を鍛える鍛冶屋。灼熱の鉄を投げる。",
  boss_volcano_2_0:"炎を翼に宿す鳥。火の粉を螺旋状に放つ。",
  boss_volcano_2_1:"溶岩を泳ぐ大トカゲ。重い突進を繰り返す。",
  boss_volcano_3_1:"小鬼を統べる親分。子分を召喚して迎え撃つ。",
  boss_space_1_1:"星の軌道を計算し、弾を放つ天文台の博士。",
  boss_space_2_0:"星の海を泳ぐクジラ。周囲のものを吸い寄せる。",
  boss_space_2_1:"隕石ゴーレムの王。隕石の雨を降らせる。",
  boss_space_3_1:"円盤の船長。光線と部下の連携で攻める。",
  boss_mirror_1_0:"ふたりでひとつの魔女。鏡像のように動きを重ねる。",
  boss_mirror_1_1:"仮面の奇術師。瞬間移動し、光を三方向に分ける。",
  boss_mirror_2_0:"ガラスの羽をもつ蝶。光の鱗粉を螺旋状に撒く。",
  boss_mirror_2_1:"意思を宿した三面鏡。光を幾筋にも分ける。",
  boss_mirror_0:'白い宮殿の奥に佇む、黄色いローブの何者か。名も素顔も謎のまま。',
};
// 層: 1コースは3つの層。深い層ほど敵が強く、種類が増え、景色が禍々しくなる。ボスは各層に2体の候補
const LAYERS = [
  {name:'第1層', hp:1.00, dmg:1.00, pre:'',          kinds:['shot', 'rush']},
  {name:'第2層', hp:2.59, dmg:1.38, pre:'怒れる',    kinds:['shot', 'rush', 'brute', 'heavy'], pulse:'', tint:'rgba(70,0,60,.24)',  vein:'rgba(255,60,140,', veins:6,  wall:'rgba(90,10,70,.28)', aura:'#c040a0', wisp:8},
  {name:'第3層', hp:4.26, dmg:1.7, pre:'禍々しき',  kinds:['shot', 'rush', 'brute', 'heavy', 'dark', 'fiend'], pulse:'blood', tint:'rgba(60,0,10,.40)', vein:'rgba(255,40,40,', veins:14, wall:'rgba(110,0,20,.42)', aura:'#ff2a2a', wisp:16},
];
// コースごとの深い層の雰囲気（なければ LAYERS のまま＝禍々しく）。宇宙は混沌に、鏡は燦燦と

const DEEP = {
  ruins:[{tint:'rgba(25,90,91,.20)',wall:'rgba(28,73,74,.20)',aura:'#a4eac8',wisp:7,pulse:''},{tint:'rgba(12,48,65,.32)',wall:'rgba(18,61,70,.25)',aura:'#6acbd7',wisp:10,pulse:''}],
  space:  [{tint:'rgba(30,0,70,.22)', vein:'rainbow', veins:8, wall:'rgba(80,20,140,.25)', aura:'#b060ff', wisp:10, pulse:''},
           {tint:'rgba(20,0,50,.34)', vein:'rainbow', veins:18, wall:'rgba(120,0,160,.35)', aura:'#ff40ff', wisp:18, pulse:'chaos'}],
  overworld:[{tint:'rgba(31,78,59,.16)',vein:'rainbow',veins:8,wall:'rgba(65,91,64,.20)',aura:'#f0cc9c',wisp:9,pulse:''},{tint:'rgba(35,14,60,.22)',vein:'rainbow',veins:14,wall:'rgba(43,54,91,.3)',aura:'#bbf7b5',wisp:16,pulse:'chaos'}],
  mirror: [{tint:'rgba(255,236,190,.16)', vein:'rgba(255,214,120,', veins:6, wall:'rgba(255,230,160,.22)', aura:'#ffe27a', wisp:0, motes:12, pulse:''},
           {tint:'rgba(255,246,215,.28)', vein:'rgba(255,240,170,', veins:12, wall:'rgba(255,240,190,.36)', aura:'#fff2a0', wisp:0, motes:24, pulse:'shine'}],
};
// 開発用の調整案（まだ正式ではない。URL に ?debug&tune=A などを付けたときだけ効く）。L[0]=1層（変えない）・L[1]=2層・L[2]=3層
// eHp/eDmg=敵のHP・攻撃の倍率、spd=新しい雑魚の弾の速さ、cd=攻撃の頻度（大きいほど多い）、rng=攻撃を始める間合い、dmg=新しい雑魚の攻撃の重さ、mix=新しい雑魚の割合、combo=1つの波に入れる攻撃の系統の数
const TUNES = {
  A: {name:'数字だけ（HPと攻撃を上げる）', L:[null, {eHp:1.15, eDmg:1.3}, {eHp:1.3, eDmg:1.7}]},
  B: {name:'攻撃の質（弾速・射程・頻度）', L:[null, {spd:1.15, cd:1.2, rng:1.15, dmg:1.15}, {spd:1.3, cd:1.4, rng:1.3, dmg:1.35}]},
  D: {name:'C＋弾をさらに速く・多く（予告は同じ）', L:[null, {spd:1.3, cd:1.5, rng:1.2, dmg:1.35, mix:.8, combo:2}, {spd:1.55, cd:1.9, rng:1.35, dmg:1.7, mix:.9, combo:3}]},
  E: {name:'D＋敵の攻撃を少し重く', L:[null, {spd:1.3, cd:1.5, rng:1.2, dmg:1.35, mix:.8, combo:2, eDmg:1.15}, {spd:1.55, cd:1.9, rng:1.35, dmg:1.7, mix:.9, combo:3, eDmg:1.3}]},
  F: {name:'D＋敵のHPと攻撃を少し上げる', L:[null, {spd:1.3, cd:1.5, rng:1.2, dmg:1.35, mix:.8, combo:2, eHp:1.15, eDmg:1.25}, {spd:1.55, cd:1.9, rng:1.35, dmg:1.7, mix:.9, combo:3, eHp:1.3, eDmg:1.5}]},
  G: {name:'D＋敵のHPと攻撃をもっと上げる', L:[null, {spd:1.3, cd:1.5, rng:1.2, dmg:1.35, mix:.8, combo:2, eHp:1.25, eDmg:1.4}, {spd:1.55, cd:1.9, rng:1.35, dmg:1.7, mix:.9, combo:3, eHp:1.5, eDmg:1.8}]},
  H: {name:'D＋すべての敵の攻撃の回数を増やす・HP少し上げる（攻撃の重さは変えない）', L:[null, {spd:1.3, cd:1.5, rng:1.2, dmg:1.35, mix:.8, combo:2, eHp:1.25, cdAll:1.35, cdBig:1.25}, {spd:1.55, cd:1.9, rng:1.35, dmg:1.7, mix:.9, combo:3, eHp:1.5, cdAll:1.7, cdBig:1.5}]},
  I: {name:'H＋攻撃の回数をもっと増やす', L:[null, {spd:1.3, cd:1.7, rng:1.2, dmg:1.35, mix:.8, combo:2, eHp:1.25, cdAll:1.5, cdBig:1.35}, {spd:1.55, cd:2.2, rng:1.35, dmg:1.7, mix:.9, combo:3, eHp:1.5, cdAll:2.0, cdBig:1.7}]},
  J: {name:'H＋雑魚のスキル・2・3層のエリートとボスを強く・ボスの波（回ってよける）・うしろのコースほど攻撃を広く速く', L:[{skill:1}, {spd:1.3, cd:1.5, rng:1.2, dmg:1.35, mix:.8, combo:2, eHp:1.25, cdAll:1.35, cdBig:1.4, bigHp:1.2, skill:1, wave:{v:6.5, f:1}}, {spd:1.55, cd:1.9, rng:1.35, dmg:1.7, mix:.9, combo:3, eHp:1.5, cdAll:1.7, cdBig:1.8, bigHp:1.4, skill:1, wave:{v:7.5, f:1.3}}], co:{space:{eHp:1.2, cdAll:1.2, cd:1.15}, volcano:{cd:1.05}, mirror:{cd:1.1}}},
  K: {name:'J＋攻撃の回数とボスの波をもっと多く・HPを少し上げる（3.5秒で撃てるぶん）', L:[{skill:1}, {spd:1.3, cd:1.7, rng:1.2, dmg:1.35, mix:.8, combo:2, eHp:1.35, cdAll:1.6, cdBig:1.6, bigHp:1.3, skill:1, wave:{v:6.5, f:1.3}}, {spd:1.55, cd:2.2, rng:1.35, dmg:1.7, mix:.9, combo:3, eHp:1.7, cdAll:2.1, cdBig:2.1, bigHp:1.6, skill:1, wave:{v:7.5, f:1.7}}], co:{space:{eHp:1.2, cdAll:1.2, cd:1.15}, volcano:{cd:1.05}, mirror:{cd:1.1}}},
  L: {name:'K＋攻撃の回数・ボスの波・HPをさらに（ある程度・上手の自動プレイヤーで約50%をめざす）', L:[{skill:1}, {spd:1.35, cd:1.9, rng:1.25, dmg:1.35, mix:.85, combo:2, eHp:1.45, cdAll:1.85, cdBig:1.8, bigHp:1.4, skill:1, wave:{v:6.8, f:1.5}}, {spd:1.6, cd:2.5, rng:1.4, dmg:1.7, mix:.9, combo:3, eHp:1.9, cdAll:2.5, cdBig:2.4, bigHp:1.8, skill:1, wave:{v:7.8, f:2}}], co:{space:{eHp:1.2, cdAll:1.2, cd:1.15}, volcano:{cd:1.05}, mirror:{cd:1.1}}},
  M: {name:'L＋コースの順に難しく（砂漠を上げる・宇宙はとくに）', L:[{skill:1}, {spd:1.35, cd:1.9, rng:1.25, dmg:1.35, mix:.85, combo:2, eHp:1.45, cdAll:1.85, cdBig:1.8, bigHp:1.4, skill:1, wave:{v:6.8, f:1.5}}, {spd:1.6, cd:2.5, rng:1.4, dmg:1.7, mix:.9, combo:3, eHp:1.9, cdAll:2.5, cdBig:2.4, bigHp:1.8, skill:1, wave:{v:7.8, f:2}}], co:{cave:{cdAll:1.03, cd:1.03}, desert:{eHp:1.24, cdAll:1.06, cd:1.06}, glacier:{eHp:1.05, cdAll:1.09, cd:1.09}, volcano:{eHp:1.14, cdAll:1.12, cd:1.12}, space:{eHp:1.33, cdAll:1.25, cd:1.25}, mirror:{eHp:1.18, cdAll:1.3, cd:1.3}}},
  N: {name:'M を新しい報酬とお店に合わせて少しゆるめる（HPと攻撃の回数を約2割下げる）', L:[{skill:1}, {spd:1.3, cd:1.6, rng:1.2, dmg:1.3, mix:.8, combo:2, eHp:1.25, cdAll:1.5, cdBig:1.45, bigHp:1.2, skill:1, wave:{v:6.6, f:1.25}}, {spd:1.5, cd:2.0, rng:1.35, dmg:1.55, mix:.9, combo:3, eHp:1.55, cdAll:2.0, cdBig:1.9, bigHp:1.45, skill:1, wave:{v:7.4, f:1.6}}], co:{cave:{cdAll:1.03, cd:1.03}, desert:{eHp:1.24, cdAll:1.06, cd:1.06}, glacier:{eHp:1.05, cdAll:1.09, cd:1.09}, volcano:{eHp:1.14, cdAll:1.12, cd:1.12}, space:{eHp:1.33, cdAll:1.25, cd:1.25}, mirror:{eHp:1.18, cdAll:1.3, cd:1.3}}},
  O: {name:'N＋コースごとに敵の数と仕掛けを増やす（HPはあまり上げない）。上手な自動プレイヤーで 7・4・3・3・2・2・1（8回中）をめざす', L:[{skill:1}, {spd:1.3, cd:1.6, rng:1.2, dmg:1.3, mix:.8, combo:2, eHp:1.25, cdAll:1.5, cdBig:1.45, bigHp:1.2, skill:1, wave:{v:6.6, f:1.25}}, {spd:1.5, cd:2.0, rng:1.35, dmg:1.55, mix:.9, combo:3, eHp:1.55, cdAll:2.0, cdBig:1.9, bigHp:1.45, skill:1, wave:{v:7.4, f:1.6}}], co:{cave:{cdAll:1.03, cd:1.03, cnt:1.1}, desert:{eHp:1.24, cdAll:1.06, cd:1.06, cnt:1.2, sk2:1}, glacier:{eHp:1.1, cdAll:1.1, cd:1.1, cnt:1.25, sk2:1, gim2:1, ebs:1.2, waveF:1.2}, volcano:{eHp:1.15, cdAll:1.15, cd:1.15, cnt:1.3, sk2:1, gim2:1, waveF:1.2}, space:{eHp:1.33, cdAll:1.25, cd:1.25, cnt:1.35, sk2:1, gim2:1, ebs:1.15, waveF:1.3}, mirror:{eHp:1.2, cdAll:1.3, cd:1.3, cnt:1.45, sk2:1, gim2:1, waveF:1.4}}},
  O2: {name:'O をもっと強く（敵の数・3層の雑魚はスキル3つ）。上手な自動プレイヤーで 7・4・3・3・2・2・1（8回中）をめざす', L:[{skill:1}, {spd:1.3, cd:1.6, rng:1.2, dmg:1.3, mix:.8, combo:2, eHp:1.25, cdAll:1.5, cdBig:1.45, bigHp:1.2, skill:1, wave:{v:6.6, f:1.25}}, {spd:1.5, cd:2.0, rng:1.35, dmg:1.55, mix:.9, combo:3, eHp:1.55, cdAll:2.0, cdBig:1.9, bigHp:1.45, skill:1, wave:{v:7.4, f:1.6}}], co:{cave:{cdAll:1.03, cd:1.03, cnt:1.15}, desert:{eHp:1.24, cdAll:1.06, cd:1.06, cnt:1.35, sk2:1}, glacier:{eHp:1.1, cdAll:1.1, cd:1.1, cnt:1.6, sk2:1, sk3:1, gim2:1, ebs:1.2, waveF:1.3}, volcano:{eHp:1.15, cdAll:1.15, cd:1.15, cnt:1.55, sk2:1, sk3:1, gim2:1, waveF:1.3}, space:{eHp:1.33, cdAll:1.25, cd:1.25, cnt:1.7, sk2:1, sk3:1, gim2:1, ebs:1.15, waveF:1.5}, mirror:{eHp:1.2, cdAll:1.3, cd:1.3, cnt:1.7, sk2:1, sk3:1, gim2:1, waveF:1.5}}},
  O3: {name:'O2 をさらに（洞くつ・氷河・宇宙を中心に敵の数と弾）。上手な自動プレイヤーで 7・4・3・3・2・2・1（8回中）をめざす', L:[{skill:1}, {spd:1.3, cd:1.6, rng:1.2, dmg:1.3, mix:.8, combo:2, eHp:1.25, cdAll:1.5, cdBig:1.45, bigHp:1.2, skill:1, wave:{v:6.6, f:1.25}}, {spd:1.5, cd:2.0, rng:1.35, dmg:1.55, mix:.9, combo:3, eHp:1.55, cdAll:2.0, cdBig:1.9, bigHp:1.45, skill:1, wave:{v:7.4, f:1.6}}], co:{cave:{cdAll:1.08, cd:1.08, cnt:1.35, sk2:1}, desert:{eHp:1.24, cdAll:1.06, cd:1.06, cnt:1.35, sk2:1}, glacier:{eHp:1.1, cdAll:1.3, cd:1.25, cnt:1.9, sk2:1, sk3:1, gim2:1, ebs:1.35, waveF:1.6}, volcano:{eHp:1.15, cdAll:1.2, cd:1.2, cnt:1.75, sk2:1, sk3:1, gim2:1, waveF:1.4}, space:{eHp:1.33, cdAll:1.4, cd:1.35, cnt:2.0, sk2:1, sk3:1, gim2:1, ebs:1.3, waveF:1.8}, mirror:{eHp:1.2, cdAll:1.35, cd:1.35, cnt:1.9, sk2:1, sk3:1, gim2:1, waveF:1.6}}},
  O4: {name:'O3 から 宇宙・鏡をさらに、氷河を少し、砂漠を少しゆるめる。上手な自動プレイヤーで 7・4・3・3・2・2・1（8回中）をめざす', L:[{skill:1}, {spd:1.3, cd:1.6, rng:1.2, dmg:1.3, mix:.8, combo:2, eHp:1.25, cdAll:1.5, cdBig:1.45, bigHp:1.2, skill:1, wave:{v:6.6, f:1.25}}, {spd:1.5, cd:2.0, rng:1.35, dmg:1.55, mix:.9, combo:3, eHp:1.55, cdAll:2.0, cdBig:1.9, bigHp:1.45, skill:1, wave:{v:7.4, f:1.6}}], co:{cave:{cdAll:1.08, cd:1.08, cnt:1.35, sk2:1}, desert:{eHp:1.2, cdAll:1.05, cd:1.05, cnt:1.25, sk2:1}, glacier:{eHp:1.1, cdAll:1.35, cd:1.3, cnt:2.0, sk2:1, sk3:1, gim2:1, ebs:1.4, waveF:1.7}, volcano:{eHp:1.15, cdAll:1.2, cd:1.2, cnt:1.75, sk2:1, sk3:1, gim2:1, waveF:1.4}, space:{eHp:1.33, cdAll:1.55, cd:1.5, cnt:2.3, sk2:1, sk3:1, gim2:1, ebs:1.4, waveF:2.1}, mirror:{eHp:1.2, cdAll:1.55, cd:1.5, cnt:2.3, sk2:1, sk3:1, gim2:1, ebs:1.2, waveF:2.0}, overworld:{from2:1,eHp:1.18,cdAll:1.48,cd:1.4,cnt:2.1,sk2:1,sk3:1,gim2:1,ebs:1.18,waveF:1.85}}},
  O5: {name:'O4 に 森・洞くつ・砂漠の2〜3層の敵の数と攻撃の回数を足す（適当なプレイでは勝てないように）。O3 から 宇宙・鏡をさらに、氷河を少し、砂漠を少しゆるめる。上手な自動プレイヤーで 7・4・3・3・2・2・1（8回中）をめざす', L:[{skill:1}, {spd:1.3, cd:1.6, rng:1.2, dmg:1.3, mix:.8, combo:2, eHp:1.25, cdAll:1.5, cdBig:1.45, bigHp:1.2, skill:1, wave:{v:6.6, f:1.25}}, {spd:1.5, cd:2.0, rng:1.35, dmg:1.55, mix:.9, combo:3, eHp:1.55, cdAll:2.0, cdBig:1.9, bigHp:1.45, skill:1, wave:{v:7.4, f:1.6}}], co:{forest:{from2:1, cnt:1.3, cdAll:1.12, cd:1.12, sk2:1}, cave:{from2:1, cdAll:1.15, cd:1.15, cnt:1.6, sk2:1}, desert:{eHp:1.2, cdAll:1.12, cd:1.12, cnt:1.5, sk2:1}, glacier:{eHp:1.1, cdAll:1.35, cd:1.3, cnt:2.0, sk2:1, sk3:1, gim2:1, ebs:1.4, waveF:1.7}, volcano:{eHp:1.15, cdAll:1.2, cd:1.2, cnt:1.75, sk2:1, sk3:1, gim2:1, waveF:1.4}, ruins:{eHp:1.22,cdAll:1.34,cd:1.30,cnt:2.0,sk2:1,sk3:1,gim2:1,ebs:1.18,waveF:1.75}, space:{eHp:1.33, cdAll:1.55, cd:1.5, cnt:2.3, sk2:1, sk3:1, gim2:1, ebs:1.4, waveF:2.1}, mirror:{eHp:1.2, cdAll:1.55, cd:1.5, cnt:2.3, sk2:1, sk3:1, gim2:1, ebs:1.2, waveF:2.0}, overworld:{from2:1,eHp:1.18,cdAll:1.48,cd:1.4,cnt:2.1,sk2:1,sk3:1,gim2:1,ebs:1.18,waveF:1.85}}},
  C: {name:'質＋複合配置（系統のちがう攻撃を同じ波に）', L:[null, {spd:1.15, cd:1.2, rng:1.15, dmg:1.15, mix:.75, combo:2}, {spd:1.3, cd:1.4, rng:1.3, dmg:1.35, mix:.85, combo:3}]},
};
const FAM = {mortar:'床', bomber:'床', burrow:'床', mason:'床', sniper:'狙い', kite:'狙い', orbit:'狙い', homing:'狙い', fan:'広がり', wave:'広がり', ring:'広がり', lancer:'近接', feint:'近接', summon:'支援', healer:'支援', aura:'支援'}; // 攻撃の系統
// 2・3層の雑魚: id, 名前, 出る層, 役割（shot撃つ・rush突っこむ・swarm群れ・tank かたい大型・split分裂・trap罠・shield盾持ち・fly飛ぶ）
const EXTRA_ADD = [];
// 2026-12-26 雑魚を約4倍に。1コースに 1層目4・2層目6・3層目8 を足す（攻撃の動き role は16種、ROLES に説明）。絵が届くまでは仮の絵（tmp）
// 3層目は、灰と祈りの世界から来た、不穏な者たち
const ROLES = {
  homing:'緩やかに曲がる追尾弾。',
  fan:'溜めの後、扇状に5発。',
  wave:'波打つ弾を2発放つ。',
  ring:'発光を合図に全周へ輪状弾を放つ。',
  mortar:'予告した足元に攻撃を落とす。',
  kite:'接近すると後退しながら射撃。',
  lancer:'赤い光の粒が示す方向へ突進。',
  feint:'白線はフェイント、赤線は突進。停止中は玉の威力1.5倍。',
  summon:'一定間隔で手下を召喚。',
  healer:'緑の光で結んだ仲間を回復。',
  aura:'周囲の仲間を守り、玉のダメージを半減させる。',
  bomber:'接近すると発光し、1秒後に爆発する。',
  burrow:'地中に潜り、光が集まった床から飛び出して弾を放つ。潜行中は攻撃無効。',
  mason:'周囲に壁を生やして進路を塞ぐ。生えた壁は玉や爆弾で壊せる。',
  sniper:'光の粒が示す方向へ高速弾を1発。',
  orbit:'旋回しながら射撃。',
};
const EXTRA2 = {
  forest: [[1,'mossling','苔の見習い','fan'],[1,'sporer','胞子まき','mortar'],[1,'acornguard','どんぐり衛兵','kite'],[1,'leafling','木の葉の使い魔','orbit'],
    [2,'shroomdancer','毒きのこの踊り子','ring'],[2,'vinesprite','つる編みの精','mason'],[2,'sapslug','樹液のなめくじ','wave'],[2,'honeybee','蜜吸い蜂','homing'],[2,'mosstortoise','苔むした亀','aura'],[2,'pollenpipe','花粉の吹き矢','sniper'],
    [3,'barkwitch','黒い樹皮の呪い師','healer'],[3,'rootcrawler','根の這い手','burrow'],[3,'rotgiant','腐れ葉の巨人','lancer'],[3,'maskdeer','仮面の鹿','feint'],[3,'eyefruit','目玉の果実','bomber'],[3,'oldwarden','古木の墓守','summon'],[3,'ashmoth','骨翅の蛾','homing'],[3,'hollowknight','うつろな森の騎士','lancer']],
  cave: [[1,'gemapprentice','宝石みがきの見習い','fan'],[1,'dripcaller','しずく呼び','mortar'],[1,'lanternmole','ランタンもぐら','kite'],[1,'crystalwisp','水晶のひとだま','orbit'],
    [2,'glowworm','光る地虫','burrow'],[2,'stalaguard','つららの番兵','mason'],[2,'echobat','こだまコウモリ','wave'],[2,'oreeater','鉱石くい','aura'],[2,'gemspitter','宝石はき','sniper'],[2,'mushkeeper','きのこの番人','healer'],
    [3,'blindmonk','盲目の祈り手','ring'],[3,'chainminer','鎖の坑夫','lancer'],[3,'deepeye','深淵の目','homing'],[3,'bonelamp','骨のランプ持ち','summon'],[3,'shardwraith','かけらの亡霊','feint'],[3,'cryingstone','泣く石像','mortar'],[3,'tunnelmaw','坑道の口','bomber'],[3,'darkcrystal','黒水晶のかたまり','aura']],
  desert: [[1,'sandscribe','砂文字の見習い','wave'],[1,'jarmage','つぼの魔法使い','mortar'],[1,'dunehopper','砂丘とび','kite'],[1,'sunwisp','日だまりの精','orbit'],
    [2,'beetleroller','ふんころがし','lancer'],[2,'mirageimp','かげろうの小鬼','feint'],[2,'thornlizard','とげトカゲ','fan'],[2,'oasisfrog','オアシスがえる','healer'],[2,'sandshark','砂ザメ','burrow'],[2,'brickgolem','れんがゴーレム','mason'],
    [3,'cursedpriest','呪われた神官','ring'],[3,'tombscarab','墓守のスカラベ','summon'],[3,'ashjackal','枯骨のジャッカル','lancer'],[3,'hourglassman','砂時計の男','sniper'],[3,'wrapwitch','包帯の魔女','aura'],[3,'sunkenking','沈んだ王の影','homing'],[3,'saltstatue','塩の像','bomber'],[3,'gravedigger','墓掘り','mortar']],
  glacier: [[1,'frostscribe','霜の見習い','fan'],[1,'snowtosser','雪玉なげ','mortar'],[1,'pengmage','ペンギンの魔法使い','kite'],[1,'flakewisp','雪のひとだま','orbit'],
    [2,'iceseal','氷のアザラシ','lancer'],[2,'aurorafish','オーロラ魚','wave'],[2,'snowmole','雪もぐら','burrow'],[2,'icebuilder','氷の大工','mason'],[2,'frostowl','霜のフクロウ','sniper'],[2,'hotspring','湯気の精','healer'],
    [3,'frozenbride','凍えた花嫁','ring'],[3,'icelancer','氷槍の亡者','lancer'],[3,'mournbell','弔いの鐘つき','summon'],[3,'paleyeti','青白い雪男','feint'],[3,'shiverghost','ふるえる亡霊','homing'],[3,'icecoffin','氷の棺','aura'],[3,'avalanche','なだれの化身','mortar'],[3,'frostbomb','凍った火薬樽','bomber']],
  volcano: [[1,'emberscribe','火の粉の見習い','fan'],[1,'magmatoss','溶岩なげ','mortar'],[1,'coalkid','石炭っ子','kite'],[1,'flamewisp','火のひとだま','orbit'],
    [2,'lavaeel','溶岩ウナギ','wave'],[2,'ashmole','灰もぐら','burrow'],[2,'forgeimp','かじ場の小鬼','mason'],[2,'fireant','火アリの兵隊','lancer'],[2,'smokebird','けむり鳥','sniper'],[2,'pumicehealer','軽石の癒し手','healer'],
    [3,'burnedmonk','焼けた修道士','ring'],[3,'chainedbeast','鎖つきの獣','feint'],[3,'cinderqueen','燃えさしの女王','summon'],[3,'obsidianknight','黒曜の骸騎士','lancer'],[3,'magmaheart','溶岩の心臓','bomber'],[3,'ashpriest','灰の司祭','aura'],[3,'brimstone','硫黄のかたまり','mortar'],[3,'hellwatcher','見張りの目','homing']],
  ruins: [[1,'lanternfish','灯籠魚','orbit'],[1,'diver','空の潜水服','kite'],[1,'coralbot','珊瑚の掃除機','fan'],[1,'valveimp','弁を回す小鬼','mortar'],
    [2,'tramghost','軌道の亡霊','lancer'],[2,'pressurebot','圧力計の歩兵','sniper'],[2,'pipeworm','管を食む虫','burrow'],[2,'medusa','電線クラゲ','wave'],[2,'cablefish','導線巻き','homing'],[2,'gearwarden','歯車の修理屋','healer'],
    [3,'drownedmage','刻拍の亡霊','ring'],[3,'corewisp','磁気帯の亡者','homing'],[3,'siren','足長の莢','summon'],[3,'walkingtank','眠り玉','lancer'],[3,'shellengine','鞘のまぼろし','aura'],[3,'rupturedeye','折り畳みの残機','bomber'],[3,'abyssdiver','錆びた重錘','feint'],[3,'rustpriest','錆の祈祷師','mortar']],
  space: [[1,'starscribe','星読みの見習い','wave'],[1,'cometcaller','ほうき星呼び','mortar'],[1,'moonhopper','月うさぎ','kite'],[1,'satellite','小さな衛星','orbit'],
    [2,'ufo','円盤','sniper'],[2,'nebulaslug','星雲なめくじ','homing'],[2,'warpimp','ワープ小僧','burrow'],[2,'asteroid','小惑星','lancer'],[2,'robotmedic','おくすりロボ','healer'],[2,'gravitycube','重力キューブ','mason'],
    [3,'voidpriest','虚空の神官','ring'],[3,'eyecluster','化石の星座','homing'],[3,'blackstar','黒い星','bomber'],[3,'starshepherd','星の羊飼い','summon'],[3,'silentastronaut','声のない宇宙飛行士','feint'],[3,'orbitking','軌道の王','aura'],[3,'darkcomet','黒いほうき星','lancer'],[3,'quasar','またたく核','fan']],
  mirror: [[1,'glassscribe','ガラス文字の見習い','fan'],[1,'prismcaller','プリズム呼び','mortar'],[1,'reflectkid','うつしっ子','kite'],[1,'shardwisp','かけらのひとだま','orbit'],
    [2,'twinmask','合わせの双子','feint'],[2,'kaleido','万華鏡の虫','wave'],[2,'glasssmith','ガラス職人','mason'],[2,'mirrorlancer','鏡の槍兵','lancer'],[2,'lenseye','レンズの目','sniper'],[2,'polisher','鏡みがき','healer'],
    [3,'brokenbride','割れた鏡の花嫁','ring'],[3,'faceless','顔のない客','burrow'],[3,'echoqueen','残像の女王','summon'],[3,'crackedking','ひびの王','aura'],[3,'shadowtwin','影のふたご','homing'],[3,'glassbomb','ガラスの爆弾魔','bomber'],[3,'lightthief','光どろぼう','lancer'],[3,'prismgod','虹の偶像','mortar']],
};
const EN_ART = ['forest', 'cave', 'desert', 'glacier', 'volcano', 'ruins', 'space', 'mirror', 'overworld']; // 新しい雑魚の専用の絵が届いたコース（届くまでは同じ層の雑魚の絵を借りる）
for (const [c, l] of Object.entries(EXTRA2)) for (const [layer, id, name, role] of l) EXTRA_ADD.push([c, {id, name, layer, role, tmp: !EN_ART.includes(c), nw: true}]);
const EXTRA = {
  forest: [{"id": "boar", "name": "牙イノシシ", "layer": 2, "role": "rush"}, {"id": "flower", "name": "人食い花", "layer": 2, "role": "shot"}, {"id": "imp", "name": "森の小悪魔", "layer": 3, "role": "swarm"}, {"id": "treant", "name": "歩く大木", "layer": 3, "role": "tank"}],
  cave: [{"id": "bats", "name": "コウモリの群れ", "layer": 2, "role": "swarm"}, {"id": "slime", "name": "光るスライム", "layer": 2, "role": "split"}, {"id": "mimic", "name": "宝箱ミミック", "layer": 3, "role": "trap"}, {"id": "lizard", "name": "地底のトカゲ人", "layer": 3, "role": "rush"}],
  desert: [{"id": "scorpion", "name": "サソリ", "layer": 2, "role": "rush"}, {"id": "cactus", "name": "サボテンの精", "layer": 2, "role": "shot"}, {"id": "mummy", "name": "ミイラ兵", "layer": 3, "role": "swarm"}, {"id": "worm", "name": "砂のワーム", "layer": 3, "role": "tank"}],
  glacier: [{"id": "wolf", "name": "雪オオカミ", "layer": 2, "role": "rush"}, {"id": "fairy", "name": "氷の妖精", "layer": 2, "role": "shot"}, {"id": "yeti", "name": "雪男", "layer": 3, "role": "tank"}, {"id": "golem", "name": "つららのゴーレム", "layer": 3, "role": "shield"}],
  volcano: [{"id": "salamander", "name": "火トカゲ", "layer": 2, "role": "rush"}, {"id": "slime", "name": "溶岩スライム", "layer": 2, "role": "split"}, {"id": "imp", "name": "小鬼インプ", "layer": 3, "role": "swarm"}, {"id": "hound", "name": "炎の魔犬", "layer": 3, "role": "rush"}],
  ruins:[{id:'eel',name:'刻印機',layer:2,role:'rush'},{id:'crab',name:'制御盤の蟹',layer:2,role:'shield'},{id:'reactor',name:'沈んだ炉心',layer:3,role:'shot'},{id:'wreckbeast',name:'大口の泥食い',layer:3,role:'tank'}],
  space: [{"id": "jelly", "name": "星くずクラゲ", "layer": 2, "role": "fly"}, {"id": "golem", "name": "隕石ゴーレム", "layer": 2, "role": "tank"}, {"id": "alien", "name": "宇宙人", "layer": 3, "role": "shot"}, {"id": "beast", "name": "星座の獣", "layer": 3, "role": "rush"}],
  mirror: [{"id": "fairy", "name": "鏡の妖精", "layer": 2, "role": "shot"}, {"id": "hand", "name": "動く手鏡", "layer": 2, "role": "shield"}, {"id": "shadow", "name": "影の分身", "layer": 3, "role": "swarm"}, {"id": "clown", "name": "仮面の道化", "layer": 3, "role": "trap"}],
};
// 既存の6コースの第3層のボス12体は、外界で別種へ変異し、2層目の通常敵になった。
// origin は図鑑で参照できる由来。1/3層目には決して出ない。
const OW_EXTRA = [
  [1,'bloom','反芻する花骨','fan','花も骨も同じ根で呼吸する。'],
  [1,'echo','反響の獣','wave','反響した声が次の胴体となる。'],
  [1,'shell','殻の中の海','aura','巻貝の薄膜内に海流と魚が混生する。'],
  [1,'glassmoss','擬態する光藻','mason','光を真似る苔が物質に変わる。'],
  [2,'forestdevil','根の再編者','summon','菌糸と鉱物が悪魔の輪郭を描き直した。','boss_forest_3_0'],
  [2,'owlking','羽眼の聖王','homing','羽根と鱗に拡散した眼が王の残存意識を宿す。','boss_forest_3_1'],
  [2,'batcount','結晶膜の伯爵','feint','飛膜が鉱脈のような樹の根へ置き換わる。','boss_cave_1'],
  [2,'blinddragon','透骨の盲竜','sniper','生きた洞窟が透明な骨格を持った。','boss_cave_3_1'],
  [2,'pharaoh','標本の黄金王','ring','砂と金属と標本繊維の群体が冠を形作る。','boss_desert_0'],
  [2,'mummyguard','包根の番人','healer','包帯は皮膚へ、石棺は根へと分かたれる。','boss_desert_3_1'],
  [2,'yetielder','逆温の長老','lancer','氷の毛皮の内側に熱そのものが棲みついた。','boss_glacier_3_0'],
  [2,'icedragon','晶鱗の氷竜','wave','竜の鱗が生きた雪結晶と共鳴する。','boss_glacier_3_1'],
  [2,'hornedking','冷炎の角王','bomber','燃えない溶岩の裡に骨と珊瑚が増殖する。','boss_volcano_0'],
  [2,'impchief','小鬼の群体長','summon','個体だった小鬼たちの境界がなくなった。','boss_volcano_3_1'],
  [2,'blackhole','湾曲する使者','orbit','事象の地平に触れ、身体そのものが曲がる。','boss_space_1'],
  [2,'aliencaptain','胞艦の船長','mortar','艦内が器官になり、船長と宇宙船が一体化した。','boss_space_3_1'],
  [3,'entropy','崩壊の法則','mortar','整然とした形をむしばむ、法則そのもの。'],
  [3,'chronoskin','時間の抜け殻','burrow','過去の皮を捨て、まだない未来から這い出す。'],
  [3,'causality','因果の結び目','mason','原因と結果の糸が絡まり、地形になる。'],
  [3,'oubliette','忘却の穴','homing','記憶を食べて形のない空白を広げる。'],
  [3,'ouroboros','異化したウロボロス','ring','尾も口も無限に分岐する永劫の輪。'],
  [3,'atlas','重力のアトラス','lancer','天球を支えるはずの巨人を、重力が内へ折る。'],
  [3,'narcissus','影となったナルキッソス','feint','像に愛された者が自分の影へ変異した。'],
  [3,'chimera','神話の断片群体','summon','忘れられた物語たちの断片が一個体を名乗る。'],
];
EXTRA.overworld=OW_EXTRA.map(([layer,id,name,role,note,origin])=>({layer,id,name,role,note,origin,nw:true}));
NOTE.en_overworld_shot='晶膜に植物の静脈が生えた漂流者。二つの方向へ光弾を放つ。';
NOTE.en_overworld_rush='生きた裂け目が歩く。光が集まった場所へ瞬間移動する。';
for(const q of EXTRA.overworld) NOTE['en_overworld_'+q.id]=q.note+' '+ROLES[q.role];
for (const [c, q] of EXTRA_ADD) EXTRA[c].push(q); // 新しい雑魚を足す
// 雑魚の絵の名前。新しい雑魚は絵が届くまで、同じ層の今の雑魚の絵を借りる（tmp）
for (const [c, l] of Object.entries(EXTRA)) for (const q of l) if (q.nw && !NOTE[`en_${c}_${q.id}`]) NOTE[`en_${c}_${q.id}`] = (q.layer === 3 ? '' : '') + ROLES[q.role]; // 新しい雑魚の図鑑の説明
NOTE.en_ruins_shot='跳ね返る灯りの弾を放つ潜水魔法使い。';NOTE.en_ruins_rush='潜水兜に棲むヤドカリ。短い突進を繰り返す。';
Object.assign(NOTE,{en_ruins_eel:'管をしならせて突進する。',en_ruins_crab:'正面を固い殻で守りながら近づく。',en_ruins_reactor:'核から光弾を放つ。',en_ruins_wreckbeast:'瓦礫の体を引きずって迫る。'});
NOTE.en_ruins_corewisp='磁気帯をほどき、追尾する魔力弾を放つ。';NOTE.en_ruins_drownedmage='振り子を刻み、間隔を合わせて環状の弾を放つ。';NOTE.en_ruins_abyssdiver='重い錘を揺すり、フェイントの後に突進する。';
NOTE.en_ruins_rupturedeye='近づいて二枚の画面を閉じ、魔力の衝撃を放つ。';
for(const q of EXTRA.ruins)NOTE['en_ruins_'+q.id] ||= ROLES[q.role];
const exImg = (c, q) => { if (!q.tmp) return `en_${c}_${q.id}`; const base = q.layer === 1 ? ['shot', 'rush'] : EXTRA[c].filter(v => !v.tmp && v.layer === q.layer).map(v => v.id); let h = 0; for (const ch of q.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return `en_${c}_${base[h % base.length]}`; };
// ボス: コースごとに [1層, 2層, 3層] の候補。'B0'/'B1' は BOSSES の今のボス
const BL = {
  forest: [[{name: '星の杖の魔女', pats: ['home3', 'ring', 'spiral'], img: 'boss_forest_1_1'}, {...BOSSES.forest[0], img:'boss_forest_0'}], [{"name": "大きな花の精", "pats": ["ring", "summon", "spiral"], "img": "boss_forest_2_0"}, {name: '花の女王', pats: ['lob', 'summon', 'ring'], img: 'boss_forest_2_1'}, {...BOSSES.forest[1], img:'boss_forest_1'}], [{"name": "古い森の悪魔", "pats": ["warpfan", "rain", "summon"], "img": "boss_forest_3_0"}, {"name": "知恵のあるフクロウの王", "pats": ["home3", "ring", "beam"], "img": "boss_forest_3_1"}]],
  cave: [[{...BOSSES.cave[0], img:'boss_cave_0'}, {"name": "宝石商の魔導士", "pats": ["fan5", "bouncers", "home3"], "img": "boss_cave_1_1"}], [{"name": "鉱石のゴーレム", "pats": ["slam", "charge", "rain"], "img": "boss_cave_2_0"}, {"name": "光るスライムの母", "pats": ["lob", "summon", "bouncers"], "img": "boss_cave_2_1"}], [{...BOSSES.cave[1], img:'boss_cave_1'}, {"name": "地底の盲目竜", "pats": ["beam", "charge", "spiral"], "img": "boss_cave_3_1"}]],
  desert: [[{"name": "星読みの賢者", "pats": ["ring", "home3", "rain"], "img": "boss_desert_1_0"}, {"name": "蛇使いの魔女", "pats": ["spiral", "summon", "fan5"], "img": "boss_desert_1_1"}], [{...BOSSES.desert[1], img:'boss_desert_1'}, {"name": "大サソリ", "pats": ["charge", "fan5", "lob"], "img": "boss_desert_2_1"}], [{...BOSSES.desert[0], img:'boss_desert_0'}, {"name": "ミイラの番人", "pats": ["slam", "summon", "ring"], "img": "boss_desert_3_1"}]],
  glacier: [[{...BOSSES.glacier[0], img:'boss_glacier_0'}, {"name": "吹雪の老魔導士", "pats": ["rain", "ring", "fan5"], "img": "boss_glacier_1_1"}], [{...BOSSES.glacier[1], img:'boss_glacier_1'}, {"name": "雪の妖精の女王", "pats": ["spiral", "home3", "warpfan"], "img": "boss_glacier_2_1"}], [{"name": "雪男の長老", "pats": ["slam", "bouncers", "charge"], "img": "boss_glacier_3_0"}, {"name": "氷の竜", "pats": ["beam", "rain", "spiral"], "img": "boss_glacier_3_1"}]],
  volcano: [[{...BOSSES.volcano[1], img:'boss_volcano_1'}, {"name": "鍛冶屋の魔法使い", "pats": ["lob", "fan5", "slam"], "img": "boss_volcano_1_1"}], [{"name": "火の鳥", "pats": ["spiral", "rain", "warpfan"], "img": "boss_volcano_2_0"}, {"name": "溶岩の大トカゲ", "pats": ["charge", "lob", "ring"], "img": "boss_volcano_2_1"}], [{...BOSSES.volcano[0], img:'boss_volcano_0'}, {"name": "小鬼の親分", "pats": ["summon", "slam", "fan5"], "img": "boss_volcano_3_1"}]],
  ruins:[[{...BOSSES.ruins[0],img:'boss_ruins_1_0'},{name:'転がる砦',pats:['beam','rain','bouncers'],img:'boss_ruins_1_1'}],[{name:'横向きの飛翔者',pats:['charge','slam','ring'],img:'boss_ruins_2_0'},{name:'水圧の魔女',pats:['pull','spiral','lob'],img:'boss_ruins_2_1'}],[{...BOSSES.ruins[1],img:'boss_ruins_3_0'},{name:'廃都の融合巨像',pats:['slam','beam','warpfan'],img:'boss_ruins_3_1'}]],
  space: [[{...BOSSES.space[0], img:'boss_space_0'}, {"name": "天文台の博士", "pats": ["home3", "ring", "bouncers"], "img": "boss_space_1_1"}], [{"name": "星くずのクジラ", "pats": ["pull", "ring", "rain"], "img": "boss_space_2_0"}, {"name": "隕石のゴーレム王", "pats": ["slam", "rain", "charge"], "img": "boss_space_2_1"}], [{...BOSSES.space[1], img:'boss_space_1'}, {"name": "宇宙人の船長", "pats": ["beam", "summon", "home3"], "img": "boss_space_3_1"}]],
  mirror: [[{"name": "双子の魔女", "pats": ["clones", "fan5", "warpfan"], "img": "boss_mirror_1_0"}, {"name": "仮面の奇術師", "pats": ["warpfan", "prism", "home3"], "img": "boss_mirror_1_1"}], [{"name": "ガラスの蝶", "pats": ["spiral", "ring", "home3"], "img": "boss_mirror_2_0"}, {"name": "動く大鏡", "pats": ["prism", "bouncers", "ring"], "img": "boss_mirror_2_1"}], [{...BOSSES.mirror[0], img:'boss_mirror_0'}]],
};

// 外界のボスは独立した存在。通常敵の異化したボスとも共通エリートとも別種。
BL.overworld=[
  [{name:'混生の母胎',img:'boss_overworld_1_0',pats:['summon','lob','ring'],hp:1.05,gim:'regen',sp:{t:'army',name:'種の境界を越えて'},note:'さまざまな命と無生物を孵化させる母胎。'},
   {name:'境界の脱皮者',img:'boss_overworld_1_1',pats:['warpfan','clones','prism'],hp:1.02,gim:'phase',sp:{t:'cage',name:'皮膜の反転'},note:'脱ぎ捨てた皮が自らの世界に変わる。'}],
  [{name:'異相の王冠',img:'boss_overworld_2_0',pats:['ring','beam','bouncers'],hp:1.09,gim:'guard',sp:{t:'cross',name:'全相の戴冠'},note:'覇者たちの記憶が一つの概念なき王冠に凝集した。'},
   {name:'生存圧の化身',img:'boss_overworld_2_1',pats:['charge','slam','pull'],hp:1.12,gim:'enrage',sp:{t:'stampede',name:'淘汰の連鎖'},note:'生存競争が生きた圧力となり、あらゆる形を押し流す。'}],
  [{name:'名付けられぬ原初',img:'boss_overworld_3_0',pats:['ow_prism_wide','pull','ow_rain','ring'],hp:1.12,gim:'reflect',sp:{t:'ow_vortex',name:'世界以前の呼吸'},note:'分かたれる以前の命・物質・時間・意識が同居する。'},
   {name:'事象の終端',img:'boss_overworld_3_1',pats:['beam','spiral','slam','ow_warpfan'],hp:1.15,gim:'armor',sp:{t:'ow_nova',name:'最後の因果'},note:'有と無の境界、因果そのものの終着点。'}]
];
for(const b of BL.overworld.flat())NOTE[b.img]=b.note;
BOSSES.overworld=BL.overworld[2];
// Difficulty-specific story finales. Planned for Overworld: mentor (normal), opposing presence (hard).
// Leave unregistered until the encounter data and assets are approved. Existing BL bosses remain DEV/lab-selectable.
const NORMAL_FINAL_BOSSES={overworld:{
 id:'ow_final_mentor',name:'庇護の残響',img:'boss_overworld_4_mentor',pendingArt:true,hp:1.05,pats:['mentor_parry','bell_echo','seal_press','prism'],gim:'reflect',gims:['reflect','guard'],
 sp:{t:'shelter',name:'帰らぬ庇護'},note:'結界と護衛が玉を防ぐ。結界が開いた時の反撃と、時間差の波に注意。',diary:'折れた肢が何かを包み込むように動く。腕の間に隠すものは、もう何も見当たらない。',
 phase2:{img:'boss_overworld_4_mentor_phase2',hp:.92,pats:['mentor_fragments','thread_cross','prism','mentor_fragments'],gim:'guard',gims:['guard','thorns'],sp:{t:'memory',name:'守護の残片'}},
 past:{img:'boss_overworld_4_mentor_past',name:'かつての庇護者',diary:'寿命のない異界で、師はいつも凛としていた。幼い私が仰いだ姿は、今も変わらず心に残っている。',images:[
   {img:'boss_overworld_4_mentor_memory',label:'幼い日の記憶',view:'landscape',diary:'幼い頃、私は異界へ落ちた。そこで私を守ってくれたのが師だった。あの三本の指をまねて、私も術を結ぼうとした。'},
   {img:'boss_overworld_4_mentor_guard',label:'守護',view:'landscape',diary:'師は大きな術を難なく放つのに、守護の術を結ぶのは苦手だった。幼い私を守るため、三本の指で何度も結び直してくれた。あの日の祝福は、まだ私を離れない。'},
   {img:'boss_overworld_4_mentor_face',label:'面影',view:'portrait',diary:'あの静かな眼差しを、私は今も覚えている。姿が変わってしまっても、その面影を探してしまう。'}
 ]}
}},HARD_FINAL_BOSSES={overworld:{
 id:'ow_final_threat',name:'白無垢',img:'boss_overworld_4_threat',arenaImg:'boss_overworld_4_threat_arena',pendingArt:true,hp:1.55,pats:['threat_pull_beam','threat_split','threat_gate_fan','threat_erasure','threat_split','threat_pull_beam'],gim:'phase',gims:['phase','thorns'],
 sp:{t:'unmake',name:'存在の剥離'},note:'引き寄せ、反射弾、召喚門を組み合わせる。白い裂け目の核を狙う。剥離の線に当たると玉1つが短時間封じられる（1つだけなら威力低下）。回避や盾で防げる。',diary:'あれが通り過ぎた跡には、形のよく似た空洞だけが残る。空洞に何があったか、思い出そうとするほど言葉が遠くなる。'
}};
const OW_FINAL_ZONE='終域';
// Do not send an adventure to an unfinished finale. Both approved boss definitions activate Layer 4 together.
const finalArtReady=b=>!!b&&(!b.pendingArt||[b.img,b.arenaImg,b.phase2?.img,b.past?.img,...(b.past?.images||[]).map(q=>q.img)].filter(Boolean).every(k=>Object.hasOwn(ASSET_REVISIONS,k)));
function courseFinalLayer(course){return course==='overworld'&&finalArtReady(NORMAL_FINAL_BOSSES.overworld)&&finalArtReady(HARD_FINAL_BOSSES.overworld)?4:3;}
function fixedFinalBoss(course,layer,hard=false){return course==='overworld'&&layer===4&&courseFinalLayer(course)===4?(hard?HARD_FINAL_BOSSES:NORMAL_FINAL_BOSSES)[course]||null:null;}
function specialFinalBosses(course){return [NORMAL_FINAL_BOSSES[course],HARD_FINAL_BOSSES[course]].filter(b=>b&&(!b.pendingArt||courseFinalLayer(course)===4));}
for(const b of specialFinalBosses('overworld'))NOTE[b.img]=b.note;
function bossPool(course,layer,hard=false){const fixed=fixedFinalBoss(course,layer,hard), normal=BL[course]?.[layer-1]||[];if(fixed)return [...normal,fixed];return layer===3&&course!=='overworld'?[...normal,...BOSS_RARE]:normal.slice();}
function pickBoss(course,layer,baseRoll,rareRoll,forced=-1,hard=false){const fixed=fixedFinalBoss(course,layer,hard), normal=BL[course]?.[layer-1]||[];if(forced>=0){const pool=bossPool(course,layer,hard);return pool[forced%pool.length]||null;}if(fixed)return fixed;if(!normal.length)return null;
  if(layer===3&&course!=='overworld'&&rareRoll>=0&&rareRoll<RARE_BOSS_RATE*BOSS_RARE.length)return BOSS_RARE[Math.min(BOSS_RARE.length-1,Math.floor(rareRoll/RARE_BOSS_RATE))];
  return normal[Math.min(normal.length-1,Math.floor(baseRoll*normal.length))];}
// エリートとボスのギミック（1体に1つ）。ボスはそれに加えて必殺技を持つ
const GIM = {
  armor:  {col:'#c8d0d8', name:'鎧',     desc:'通常時は被ダメージ半減。技の直後に鎧が無防備になる'},
  split:  {col:'#9be8cc', name:'分裂',   desc:'HP50%で2体に分裂'},
  regen:  {col:'#5aff7a', name:'再生',   desc:'一定時間攻撃を受けないとHPが回復する'},
  reflect:{col:'#8ad8ff', name:'反射',   desc:'一定間隔で光の結界を張り、玉を無効化する'},
  phase:  {col:'#b07aff', name:'透明',   desc:'姿を消して瞬間移動。透明化中は攻撃無効'},
  enrage: {col:'#ff8a3a', name:'怒り',   desc:'HP50%未満で速度と攻撃頻度が上昇'},
  guard:  {col:'#4a8aff', name:'護衛',   desc:'旋回する盾が玉を防ぐ。盾は破壊後に再生する'},
  thorns: {col:'#ff5a8a', name:'トゲ',   desc:'一定回数命中すると反撃弾を放つ'},
  trail:  {col:'#e0b050', name:'足あと', desc:'移動した跡に危険床を残す'},
  front:  {col:'#ffe27a', name:'前盾',   desc:'正面からの攻撃を50%軽減'},
};
const SPECIAL = {ow_nova:'安全な隙間を残した弾幕と、足元の時間差攻撃',ow_vortex:'敵の中心へ引き寄せながら4方向の弾幕が旋回',shelter:'隙間を残した守護の輪と反撃',memory:'浮いた破片が順に弾を放ち、床へ落ちる',unmake:'予告された断裂が時間差で広がる',meteor:'空から連続して降り注ぐ', cross:'旋回しながら十字に光線を放つ', nova:'隙間のある弾の輪を何重にも放つ', cage:'周囲を囲み、閉じ込める', vortex:'引き寄せながら渦状に弾を放つ', stampede:'連続突進', flood:'床一面に危険領域を展開。安全地帯はごく一部', army:'多数の分身を召喚',rebirth:'以前の器が出現し、複数方向から時間差で襲う',demon:'悪魔化で斬撃が強まり、隙間のある旋風刃が何度も広がる',endless:'鞭・聖なる雨・十字の進化武器が段階的に重なる',moontrial:'大きな月を呼び、獣の札と月光の弾幕で囲む'};
/* 長期戦の調整（2026-12-27 春さん「戦闘が双方短期決戦すぎる」。数字は仮）。層ごと [1層, 2層, 3層]
   hit: 敵の1発のダメージの倍率（大技 big はこれより重いまま） / hp: 敵のHPの倍率 / cd: 攻撃の回数の倍率 / cnt: 敵の数の倍率 */
const LONG = {hit: [.8, .62, .55], big: [.95, .85, .8], hp: [1.15, 1.4, 1.5], cd: [1.1, 1.12, 1.15], cnt: [1, 1.06, 1.1]}; /* 2026-12-28 測定: 攻撃の回数と数を増やしすぎると連続の被弾が増えたので、少し戻した */
/* 全コース共通の低確率の強敵（2026-12-27 春さん。数字は仮）
   1層・2層はエリート戦と入れかわる。3層の放浪者は、通常の戦闘に割りこむ隠し強敵。p: 出る確率（その戦闘ごと）。1回の冒険でそれぞれ1回まで */
const RARE = {
  maskbook: {id:'maskbook', name:'仮面の魔導書', img:'el_rare_maskbook', layer:1, at:'elite', p:.12, hp:1.15, pats:['r_pages','r_letters'], bgm:'rare_masked', gold:1.5, artMin:2},
  eyemage:  {id:'eyemage', name:'四つ眼の術師', img:'el_rare_eyemage', layer:2, at:'elite', p:.12, hp:1.2, pats:['r_eyebeam','r_cage','r_gaze'], dual:.5, bgm:'rare_orbit', gold:2, artMin:2, legend:1},
  wanderer: {id:'wanderer', name:'禁呪の放浪者', img:'sp_wanderer', layer:3, at:'battle', p:.03, hpE:.45, pats:['w_vortex','w_curse','w_split','w_summon','w_home','w_curse'], dual:.67, bgm:'rare_wanderer', gold:3, artMin:3, art:'forbid', poses:{cast:'sp_wanderer_cast', big:'sp_wanderer_big', down:'sp_wanderer_down', leave:'sp_wanderer_leave'},
    hands:[[.142,.49],[.508,.229],[.725,.25],[.85,.344],[.15,.708],[.483,.771]], peace:10, flee:60},
};
// コースのエリート: 雑魚の強い個体。専用の絵が届くまでは、雑魚の絵を大きくして光らせる
const ELITE_C = {
  forest: [{id:'c_boar', from:'boar', name:'暴れ牙の大イノシシ', pats:['charge','fan3'], hp:1.1, gim:'armor'}, {id:'c_flower', from:'flower', name:'毒牙の大輪花', pats:['ring','lob'], hp:.95, gim:'thorns'}, {id:'c_imp', from:'imp', name:'小悪魔の頭目', pats:['warpfan','summon'], hp:.9, gim:'phase'}, {id:'c_treant', from:'treant', name:'千年の大木', pats:['slam','rain'], hp:1.2, gim:'regen'}],
  cave:   [{id:'c_bats', from:'bats', name:'吸血コウモリの長', pats:['charge','home3'], hp:.9, gim:'phase'}, {id:'c_slime', from:'slime', name:'ふくれた光スライム', pats:['lob','bouncers'], hp:1, gim:'split'}, {id:'c_mimic', from:'mimic', name:'金ぴかミミック', pats:['lob','fan3'], hp:1, gim:'thorns'}, {id:'c_lizard', from:'lizard', name:'トカゲ人の槍隊長', pats:['charge','fan3'], hp:1.05, gim:'front'}],
  desert: [{id:'c_scorpion', from:'scorpion', name:'赤毒のサソリ', pats:['charge','fan3'], hp:1, gim:'enrage'}, {id:'c_cactus', from:'cactus', name:'トゲトゲ大サボテン', pats:['ring','fan3'], hp:1.05, gim:'thorns'}, {id:'c_mummy', from:'mummy', name:'ミイラ兵の隊長', pats:['summon','slam'], hp:1, gim:'regen'}, {id:'c_worm', from:'worm', name:'大口の砂ワーム', pats:['charge','lob'], hp:1.15, gim:'trail'}],
  glacier:[{id:'c_wolf', from:'wolf', name:'白銀のオオカミ', pats:['charge','home3'], hp:.95, gim:'enrage'}, {id:'c_fairy', from:'fairy', name:'つららの妖精姫', pats:['ring','spiral'], hp:.9, gim:'reflect'}, {id:'c_yeti', from:'yeti', name:'怒れる雪男', pats:['slam','bouncers'], hp:1.2, gim:'armor'}, {id:'c_golem', from:'golem', name:'氷壁のゴーレム', pats:['slam','fan3'], hp:1.15, gim:'guard'}],
  volcano:[{id:'c_salamander', from:'salamander', name:'炎尾のトカゲ', pats:['charge','lob'], hp:1, gim:'trail'}, {id:'c_slime', from:'slime', name:'煮えたぎるスライム', pats:['lob','ring'], hp:1, gim:'split'}, {id:'c_imp', from:'imp', name:'いたずらインプ団長', pats:['warpfan','summon'], hp:.9, gim:'phase'}, {id:'c_hound', from:'hound', name:'地獄の番犬', pats:['charge','fan3'], hp:1.05, gim:'enrage'}],
  ruins:[{id:'c_eel',from:'eel',name:'逆さの曲芸師',pats:['charge','warpfan'],hp:1.0,gim:'trail'},{id:'c_crab',from:'crab',name:'風をまとう布',pats:['bouncers','slam'],hp:1.12,gim:'front'},{id:'c_reactor',from:'reactor',name:'紙巻きの演算機',pats:['beam','ring'],hp:1.05,gim:'guard'},{id:'c_wreckbeast',from:'wreckbeast',name:'泥を掬う巨腕',pats:['charge','slam'],hp:1.18,gim:'armor'}],
  space:  [{id:'c_jelly', from:'jelly', name:'星雲クラゲ', pats:['spiral','home3'], hp:.9, gim:'phase'}, {id:'c_golem', from:'golem', name:'重力ゴーレム', pats:['pull','slam'], hp:1.2, gim:'armor'}, {id:'c_alien', from:'alien', name:'宇宙人の科学者', pats:['bouncers','home3'], hp:.95, gim:'guard'}, {id:'c_beast', from:'beast', name:'十二星座の獣', pats:['charge','ring'], hp:1.05, gim:'enrage'}],
  mirror: [{id:'c_fairy', from:'fairy', name:'合わせ鏡の妖精', pats:['ring','home3'], hp:.9, gim:'reflect'}, {id:'c_hand', from:'hand', name:'よろい手鏡', pats:['bouncers','fan3'], hp:1.05, gim:'guard'}, {id:'c_shadow', from:'shadow', name:'影の本体', pats:['clones','warpfan'], hp:.95, gim:'split'}, {id:'c_clown', from:'clown', name:'笑う仮面の道化', pats:['lob','warpfan'], hp:.95, gim:'phase'}],
};
// Actual attack patterns of the ordinary course elites. Keep the notes separate from innate abilities.
const COURSE_ELITE_NOTES={
 forest:['突進と扇状の弾を交互に放つ。突進の横へ逃れ、攻撃直後を狙おう。','周囲に弾を広げ、弾を投げつける。反撃弾にも注意しよう。','途中で方向を変える弾を放ち、手下を呼ぶ。姿が戻った瞬間に攻撃しよう。','足元への一撃と降り注ぐ弾を使う。回復されないよう間を空けず攻撃しよう。'],
 cave:['勢いよく突進し、追尾する弾を放つ。直線から横に逃れよう。','弾を投げ、壁で跳ね返る弾も放つ。分裂した後も油断しない。','投げた弾と扇状の弾で近づく者を狙う。反撃弾も飛んでくる。','突進と扇状の弾で前方を攻める。盾を避け、側面から玉を当てよう。'],
 desert:['突進と扇状の弾で迫る。弱ると攻撃の間隔が短くなる。','周囲に弾を広げ、扇状にも放つ。命中時の反撃に注意しよう。','手下を呼び、足元へ一撃を加える。攻撃の間を空けると回復する。','突進しながら弾を投げる。通った跡の危険な床を避けよう。'],
 glacier:['突進と追尾弾を使う。弱るとさらに動きが速くなる。','周囲に広がる弾と渦を描く弾を放つ。光の結界が消えてから狙おう。','足元への一撃と壁で跳ね返る弾を使う。技を終えた直後に鎧が開く。','足元への一撃と扇状の弾で守りを固める。旋回する盾も破壊できる。'],
 volcano:['突進と投げた弾で襲う。尾が通った場所に危険な床が残る。','弾を投げ、周囲にも弾を広げる。分裂した個体にも注意しよう。','途中で方向を変える弾を放ち、子分を呼ぶ。姿が見える間に狙う。','突進と扇状の弾を使う。HPが減ると攻撃が速くなる。'],
 ruins:['尾が通った場所を見て突進の横へ逃れる。','正面の盾を避けて回り込み、跳ね返る弾を見切る。','周囲の盾を壊し、光線の射線を離れる。','鎧の開く攻撃直後に狙い、地面への一撃を避ける。'],
 space:['渦を描く弾と追尾弾を放つ。姿が見える間に攻撃しよう。','引き寄せる力と足元への一撃を使う。鎧が開く攻撃直後が狙い目。','壁で跳ね返る弾と追尾弾を放つ。旋回する盾を破壊できる。','突進し、周囲に弾を広げる。弱ると攻撃頻度が上がる。'],
 mirror:['周囲に広がる弾と追尾弾を放つ。光の結界がある間は玉が無効になる。','壁で跳ね返る弾と扇状の弾で攻める。旋回する盾も壊せる。','分身を作り、途中で方向を変える弾を放つ。分裂後も複数方向に注意する。','投げた弾と途中で方向を変える弾を使う。姿が見える間に攻撃しよう。']
};
for (const [c,l] of Object.entries(ELITE_C)) for (const [i,e] of l.entries()){
 const x=EXTRA[c].find(q=>q.id===e.from);e.id=c+'_'+e.from;e.img='en_'+c+'_'+e.from;e.layer=x.layer;e.course=c;e.base=x.name;e.note=COURSE_ELITE_NOTES[c][i];
}
// 外界のエリートは通常敵の上位個体ではなく、次元を食べる別種。
ELITE_C.overworld=[
 {id:'overworld_membrane',from:'bloom',name:'膜の捕食者',layer:1,hp:1.12,gim:'trail',pats:['lob','charge','ring'],note:'他の生命の膜を奪って歩く、ひとつの表面。'},
 {id:'overworld_refraction',from:'echo',name:'屈折する旅人',layer:1,hp:1.05,gim:'reflect',pats:['prism','warpfan','home3'],note:'屈折角を歩く旅人。その姿は見る方向によって変わる。'},
 {id:'overworld_palimpsest',from:'pharaoh',name:'上書きされた記憶',layer:2,hp:1.10,gim:'regen',gims:['regen','thorns'],pats:['clones','bouncers','summon'],note:'記憶が次々に新しい個体へ上書きされる。'},
 {id:'overworld_organism',from:'impchief',name:'群体の王',layer:2,hp:1.15,gim:'guard',gims:['guard','enrage'],pats:['summon','slam','pull'],note:'ある一つの生態系が歩き、抗うものを取り込む。'},
 {id:'overworld_paradox',from:'causality',name:'相反する存在',layer:3,hp:1.14,gim:'phase',gims:['phase','thorns'],pats:['ow_warpfan','ow_prism_wide','beam'],note:'相反する法則を同時に満たす、不可能な個体。'},
 {id:'overworld_fate',from:'chronoskin',name:'運命の織り手',layer:3,hp:1.16,gim:'armor',gims:['armor','trail'],pats:['ow_thread_cross','ow_rain','ow_prism_wide'],note:'未だ起きていない出来事を織り込み、回避経路を狭める。'},
];
const OW_ELITE_ATTACKS=['投げた弾と突進、周囲に広がる弾を使う。危険な床から離れよう。','途中で方向を変える弾と追尾弾を使う。光の結界がなくなってから狙おう。','分身や手下を呼び、壁で跳ね返る弾を放つ。回復される前に攻撃を続けよう。','手下を呼び、引き寄せと足元への一撃を使う。逃げ道を残して戦おう。','方向を変える弾や光線で攻める。透明な間は攻撃を避けることに集中しよう。','交差する弾と降り注ぐ弾を組み合わせる。危険な床を避けて進路を確保しよう。'];
for(const [i,e] of ELITE_C.overworld.entries()){e.note+=' '+OW_ELITE_ATTACKS[i];e.course='overworld';e.img='el_'+e.id;e.base=EXTRA.overworld.find(q=>q.id===e.from).name;NOTE[e.img]=e.note;}
// The same pool is used by actual battle selection AND the debug picker.
function elitePool(course, layer){ if(course==='overworld')return ELITE_C.overworld.filter(e=>e.layer===layer); return [...(ELITE_LAYERS[layer-1] || ELITES), ...(ELITE_C[course] || []).filter(e=>e.layer<=layer)]; }
// ボスのギミックと必殺技 [ギミック, 必殺技の型, 必殺技の名前]
const BSP = {'星の杖の魔女':['reflect','meteor','星降りの杖'], '森の古木ドルイド':['regen','flood','根っこの大地'], '大きな花の精':['regen','nova','花ふぶき'], '花の女王':['guard','cage','いばらの檻'], 'キノコの王さま':['thorns','flood','胞子の海'], '古い森の悪魔':['phase','army','悪魔の影武者'], '知恵のあるフクロウの王':['reflect','cross','知恵の十字光'],
  '水晶の大魔導士':['reflect','cross','水晶の十字'], '宝石商の魔導士':['guard','meteor','宝石の雨'], '鉱石のゴーレム':['armor','stampede','岩なだれ突進'], '光るスライムの母':['regen','flood','スライムの海'], 'コウモリ伯爵':['phase','stampede','夜の急降下'], '地底の盲目竜':['enrage','nova','地鳴りの咆哮'],
  '星読みの賢者':['reflect','meteor','流星の予言'], '蛇使いの魔女':['thorns','vortex','大蛇のうず'], '砂あらしの主':['trail','vortex','大砂あらし'], '大サソリ':['armor','stampede','毒尾の連撃'], '黄金のファラオ':['guard','cross','太陽の十字'], 'ミイラの番人':['regen','cage','封印の棺'],
  '氷の女王':['reflect','nova','絶対零度'], '吹雪の老魔導士':['trail','flood','大吹雪'], '雪だるま大王':['armor','meteor','雪玉なだれ'], '雪の妖精の女王':['phase','cross','氷晶の十字'], '雪男の長老':['enrage','stampede','雪崩の突進'], '氷の竜':['armor','vortex','氷河のブレス'],
  '灰と炎の魔法使い':['trail','meteor','灰の雨'], '鍛冶屋の魔法使い':['armor','cage','鉄の檻'], '火の鳥':['regen','nova','不死鳥の炎'], '溶岩の大トカゲ':['trail','stampede','溶岩の突撃'], '溶岩の角魔王':['enrage','flood','溶岩の海'], '小鬼の親分':['guard','army','子分の総攻撃'],
  '沈没港の吊り手':['reflect','meteor','沈没港の灯火'],'転がる砦':['guard','cross','砦の交差光'],'横向きの飛翔者':['armor','stampede','飛翔者の暴走'],'水圧の魔女':['phase','vortex','水圧の渦'],'天測機の番人':['guard','army','中枢の防衛'],'廃都の融合巨像':['enrage','nova','廃都の崩落'],
  '土星の魔女':['guard','cross','土星の環'], '天文台の博士':['reflect','meteor','流星群の観測'], '星くずのクジラ':['regen','vortex','星くずの大波'], '隕石のゴーレム王':['armor','meteor','隕石落とし'], 'ブラックホールの使者':['phase','vortex','事象の地平'], '宇宙人の船長':['guard','army','宇宙艦隊'],
  '双子の魔女':['phase','army','双子の大合唱'], '仮面の奇術師':['phase','cage','奇術の箱'], 'ガラスの蝶':['reflect','nova','ガラスの鱗粉'], '動く大鏡':['reflect','cross','反射の十字'], '？？？':['phase','army','鏡の向こうの軍勢']};
for (const l of Object.values(BL)) for (const L of l) for (const b of L){ const q = BSP[b.name]; if (q) { b.gim = q[0]; b.sp = {t: q[1], name: q[2]}; } }
for(const l of BL.ruins)for(const b of l)NOTE[b.img]='危険な光と予告を見て、攻撃を避ける。';
// 届いた専用の絵（アイテムは item_<名前>、カースは curse_<名前>）。薬は色つきの薬びん、合成の壺は ic_pot
for (const [k, q] of Object.entries(ITEMS)) if (q.kind !== 'potion' && k !== 'pot' && !q.img) q.img = 'item_' + k;
for (const [k, q] of Object.entries(CURSES)) if (q.tmp) { q.img = 'curse_' + k; delete q.tmp; }
const DEEP_ART = {forest: [2, 3], cave: [2, 3], desert: [2, 3], glacier: [2, 3], volcano: [2, 3], ruins:[1,2,3], space: [1, 2, 3], mirror: [2, 3], overworld:[2,3]}; // 2層目・3層目の専用の景色（マップ map_<コース>_L<層>・戦闘の床 floor_<コース>_L<層>）が届いたコースと層
for (const e of EVENTS) if (['stone', 'shrine', 'fountain', 'altar', 'bonealtar', 'ashaltar', 'pilgrim', 'grave', 'bell'].includes(e.id)) e.bg = 'sc_ev_' + e.id; // できごとの専用の場面
for (const l of Object.values(ELITE_C)) for (const e of l) e.img = 'el_' + e.id; // コースのエリートの専用の絵
/* 遊べるキャラ（2026-12-27 絵: ti-yo）。名前と能力は仮。今は「最初の玉の選択肢に、その子の玉が必ず入る」だけ（春さんが決めるまで） */
const CHARS = [
  {id: '',       name: 'リタ', ball: null,     bomb: 'starf',    col: '#4a6fc4', tr: '10コンボごとに小玉を3つ放つ。発動は1.2秒に1回まで'},
  {id: 'yuki',   name: 'スニェルヴュル', ball: 'ice',    bomb: 'ice',      col: '#8cc4f0', tr: '氷の玉で一定確率で凍結。凍結すると周囲も短時間凍る'},
  {id: 'kinoko', name: 'ンバルカ',     ball: 'poison', bomb: 'poison',   col: '#d9473a', tr: '毒状態の敵を倒すと、胞子で周囲の敵にも毒を広げる'},
  {id: 'goggle', name: 'ポッポ',   ball: 'bomb',   bomb: 'firework', col: '#f07a2a', tr: '爆発が命中すると、一定確率で小さな追加爆発'},
  {id: 'neko',   name: 'ネロ', fullName:'ネロ・アルフォンス・ミュスカ・バルタザール・フォン・ノクス・デ・ラ・シャトル', ball: 'blade',  bomb: 'stitch',   col: '#6a5470', tr: 'ジャスト回避時、影が近くの敵を3回斬る'},
  {id: 'mocha',  name: 'モカ',       ball: 'seed',   bomb: 'root',     col: '#8a5a3a', tr: '壁を壊すとHPが2回復し、近くの敵へ種の小玉を放つ。回復は1戦最大20。壁からアイテムが出やすくなる'},
  {id: 'hoshi',  name: 'エシュレン',       ball: 'star',   bomb: 'meteor',   col: '#9a5cc0', tr: '会心時、小さな星が別の敵に降る'},
  {id: 'luna',   name: 'イシュメル',       ball: 'moon',   bomb: 'sand',     col: '#d8d2c8', tr: '戦闘中8秒ごとに月の小玉 +1（最大3）'},
  {id: 'curse',  name: 'ネスヴォル',   ball: null,     bomb: 'seal',     col: '#5a3a6a', tr: 'HP・攻撃力は低め。カース・ヘックスの代償を恩恵に変え、合計所持数に応じて攻撃力上昇（最大5つ）', tmp: true},
  {id: 'ion', name: 'イオン', ball:'rainbow', bomb:'hole', col:'#8fe1c9', tr:'玉はLv3から。守護の祝福でバリアが再生し、移動と魔力が強化される。ブラックホールは敵弾を吸収する。'},
];
// 先頭の形と実際に残るすべての色・進化の材料に相性を乗算。重複属性は一度だけ。
const AFFINITY_RATES=Object.freeze({superGood:1.25,good:1.10,poor:.90,superPoor:.75});
// 38属性すべてが誰かの得意・苦手になる。各側で1〜2人まで、
// 2キャラ間の同じ側の重なりは最大1属性。超得意/超苦手も各側で重複しない。
// 覚醒イオンだけは苦手を持たない（それ以外は超得意1、得意4、苦手4、超苦手1）。
const CHAR_AFFINITIES=Object.freeze({
  hero:      {superGood:'split',good:['star','bubble','barrier','echo'],superPoor:'virus',poor:['laser','grav','chain','egg']},
  yuki:      {superGood:'ice',good:['water','wave','aura','clock'],superPoor:'fire',poor:['thunder','bomb','seed','quake']},
  kinoko:    {superGood:'poison',good:['bug','seed','egg','virus'],superPoor:'laser',poor:['star','blade','mirror','bolt']},
  goggle:    {superGood:'bomb',good:['fire','accel','bolt','quake'],superPoor:'ice',poor:['moon','wave','water','echo']},
  neko:      {superGood:'blade',good:['pierce','vamp','rang','deflect'],superPoor:'quake',poor:['aura','sat','bubble','resonance']},
  mocha:     {superGood:'seed',good:['grav','wind','aura','tornado'],superPoor:'bolt',poor:['fire','accel','deflect','comet']},
  hoshi:     {superGood:'star',good:['thunder','bolt','sat','comet'],superPoor:'poison',poor:['vamp','bug','seed','virus']},
  luna:      {superGood:'moon',good:['mirror','barrier','clock','deflect'],superPoor:'bomb',poor:['pierce','accel','rang','tornado']},
  curse:     {superGood:'vamp',good:['poison','chain','echo','seal'],superPoor:'star',poor:['split','rainbow','wind','barrier']},
  ion_young: {superGood:'rainbow',good:['split','moon','wave','resonance'],superPoor:'seal',poor:['pierce','poison','blade','clock']},
  ion:       {superGood:'grav',good:['rainbow','laser','mirror','sat'],superPoor:null,poor:[]},
});
const CHAR_SPELLS={hoshi:{text:'esh ren ka',meaning:'星よ、巡れ'},luna:{text:'ish mel ka',meaning:'鏡よ、返せ'},curse:{text:'neth vor ka',meaning:'影よ、虚ろになれ'}};
const ION_YOUNG_GLYPHS='\uE200\uE202', ION_EXISTENCE_MARK='\uE201', ION_GLYPHS=ION_YOUNG_GLYPHS[0]+ION_EXISTENCE_MARK+ION_YOUNG_GLYPHS[1];
const charName=id=>CHARS.find(c=>c.id===(id||''))?.name||CHARS[0].name;
/* 呪いの子: カースの悪い効果が反転したときの効果（数字は仮）。そのまま反転できないものは別の良い効果にする */
const CURSE_INV = {heart:'最大HP +30', chain:'移動速度 +18%', eye:'被ダメージ -25%', crown:'戦闘開始時 HP +6', flame:'HPの回復量が1.5倍', star:'敵のHP -15%', blood:'最大HP +20', mirror:'敵弾の速度 -20%',
  hunger:'戦闘開始時 HP +4', shackle:'合成時、結果のLv +1', frenzy:'反射回数 +3', ghost:'敵弾の速度 -13%', thorn:'アイテム所持上限 +2', swarm:'戦闘中の敵数 -20%',
  wrath:'エリートとボスの HP -12%', hunted:'盗っ人が出現せず所持金の没収なし・戦闘獲得金貨 +20%', lamp:'危険床の予告時間延長', sand:'戦闘90秒経過後、3秒ごとにHP +1（最大10）', night:'視界が狭くなる効果を無効化・会心率 +5%',
  mask:'最大HP減少なし・ボスの必殺技が1回減少', greed:'通常価格で買い物・休憩の回復量 +50%', oath:'戦闘ごとに最大HP +1（最大20）', echo:'爆弾で敵弾を消せる・HP消費なし・爆弾所持上限 +1'};

/* 動き方（2026-12-27）。run: 移動中に6コマの絵（k は立ち絵との大きさ合わせ）。bob: 上下のゆれ [幅, 速さ]。fly: 足が地面につかない */
const MOVE = {ion:{kind:'float',bob:[.045,1.7],fly:true},'': {kind: 'ride', bob: [.045, 2.6], fx: 'dust'}, mocha: {kind: 'ride', bob: [.04, 1.8], sway: .04}, kinoko: {kind: 'ride', bob: [.06, 2.0]}, luna: {kind: 'ride', bob: [.05, 1.4], sway: .05}, goggle: {kind: 'ride', bob: [.03, 7], fx: 'puff'},
  yuki: {kind: 'skate', run: 6, k: 1.04, fps: [6, 11], bob: [.012, 3], fx: 'trail'}, hoshi: {kind: 'run', run: 6, k: 1.05, fps: [7, 12], bob: [0, 0]}, neko: {kind: 'float', run: 6, k: 1.03, fps: [5, 8], bob: [.09, 1.5], fly: true}, curse: {kind: 'float', run: 6, k: 1.025, fps: [5, 8], bob: [.08, 1.2], fly: true}};
const heroImg = (ch, pose = '', mode='power') => ch==='ion'&&mode==='normal'?'hero_ion_young':'hero'+(ch?'_'+ch:'')+pose; // pose: '' / '_hurt' / '_down' / '_cheer' / '_heal'
for (const e of [...ELITE_LAYERS.slice(1).flat(),...BOSS_RARE]) NOTE[e.img]=e.note;

// 個別装着。旧13項目のキーと報酬はそのまま維持する。
const LEGACY_ACH = ACH.map(a=>a.k);
const ACH_GROUPS = {course:'探索・コース', character:'キャラクター', weapons:'玉・合成', combat:'戦闘', rooms:'施設・秘境', challenge:'アセンション'};
const PERK_TEXT = {hp:v=>`最大HP +${v}`,atk:v=>`玉の威力 +${pct(v)}`,bspd:v=>`玉の速度 +${pct(v)}`,spd:v=>`移動速度 +${pct(v)}`,bpow:v=>`爆弾の威力 +${pct(v)}`,crit:v=>`会心率 +${pct(v)}`,luck:v=>`レア出現率 +${pct(v)}`,gold0:v=>`初期所持金 +${v}`};
const reward = {hp:2,atk:.01,bspd:.01,spd:.01,bpow:.025,crit:.01,luck:.01,gold0:3};
function medal(k,name,cond,need,group,img,bon='hp',per=reward[bon]) { ACH.push({k,name,cond,need,group,img,bon,per,t:PERK_TEXT[bon]}); }
ACH.forEach((a,i)=>{a.img='md_'+i;a.group=a.k.startsWith('w_')?'course':a.k==='fuse'?'weapons':a.k==='chest'?'rooms':'combat';});
medal('w_ruins','沈んだ街の灯','海底都市をクリア',[1,3,8],'course','card_ruins','hp');
medal('w_mirror','鏡の向こう側','鏡の大迷宮をクリア',[1,3,8],'course','card_mirror','hp');
for(const c of COURSES.filter(c=>c.id!=='overworld')){
 medal('h_'+c.id,c.name+'の征服者',c.name+'を高難易度でクリア',[1,3,8],'course','card_'+c.id,'atk');
 medal('asc_'+c.id,c.name+'の試練',c.name+'をアセンション1以上でクリア',[1,3,8],'challenge','card_'+c.id,'gold0');
 for(let l=1;l<=3;l++) medal('boss_'+c.id+'_'+l,c.name+' 第'+l+'層の覇者',c.name+'の第'+l+'層ボスを撃破',[1,5,15],'course','card_'+c.id,'hp',1);
}
for(const c of CHARS.filter(c=>c.id!=='ion')){
 const id=c.id||'hero';
 medal('char_'+id,c.name+'の旅路',c.name+'でコースをクリア',[1,3,8],'character',heroImg(c.id,'_cheer'),'hp');
 medal('charhard_'+id,c.name+'の伝説',c.name+'で高難易度をクリア',[1,3,8],'character',heroImg(c.id),'atk');
}
for(const k of ELS) if(!['barrier','virus','egg'].includes(k)) medal('wd_'+k,BALLS[k].name+'の使い手',`基本の${BALLS[k].name}で累計ダメージを与える`,[500,5000,25000],'weapons','b_'+k,'bspd');
medal('barrier_guard','結界の守護者','バリア玉で敵弾を防ぐ',[10,100,500],'weapons','b_barrier','hp');
for(const [k,n,c,need,img,bon] of [
 ['evo','進化の魔法','進化玉を新たに合成',[1,10,30],'evo_0','atk'],
 ['ultimate','極みへの道','極み玉を新たに合成',[1,5,20],'evo_1','atk'],
 ['jackpot','秘伝の錬金術','未発見の秘伝合成を発見',[1,3,5],'evo_2','luck'],
 ['fourcolor','四色の輝き','4属性の玉を合成',[1,10,30],'b_rainbow','bspd'],
 ['combo100','覚醒','100 HIT以上に到達した戦闘',[1,10,60],'b_star','crit'],
 ['combo200','OVERDRIVE','200 HIT以上に到達した戦闘',[1,5,30],'b_star','crit'],
 ['combo300','限界の向こう','300 HIT以上に到達した戦闘',[1,3,20],'b_star','crit'],
 ['dodge','風を読む者','ジャスト回避に成功',[10,100,500],'b_wind','spd'],
 ['limit','逆境の輝き','限界突破を発動',[1,10,50],'fx_star','hp'],
 ['killchain','連鎖の魔術師','連鎖撃破を発動',[20,200,1000],'b_chain','atk'],
 ['bombuse','爆発の芸術家','爆弾を使用',[10,100,500],'ic_bomb','bpow'],
 ['bossno','完璧な勝利','無傷でボス戦に勝利',[1,5,20],'ic_trophy','hp'],
 ['closecall','紙一重の生還','HP10以下で戦闘に勝利',[1,5,20],'ic_heart','hp'],
 ['no_bomb','玉だけの勝利','爆弾を使わずボス戦に勝利',[1,5,20],'b_moon','atk'],
 ['dot','じわじわ蝕む','継続ダメージを与える',[1000,10000,50000],'b_poison','atk'],
 ['mikiri','見切りの達人','ボスの必殺技を見切る',[1,10,50],'b_mirror','spd'],
 ['elitewin','精鋭狩り','エリートの戦闘に勝利',[1,10,50],'ic_trophy','atk'],
 ['wins','勝利の足跡','戦闘に勝利',[10,100,500],'ui_clear','hp'],
 ['allclear','旅の終着','全コース通算クリア',[1,10,50],'ic_trophy','gold0']
]) medal(k,n,c,need,['evo','ultimate','jackpot','fourcolor'].includes(k)?'weapons':'combat',img,bon);
for(const k of ['rest','event','shop','workshop','rift','altar']) medal('visit_'+k,NODES[k]+'の旅人',NODES[k]+'の部屋を探索し終える',[1,10,30],'rooms','node_'+k,'gold0');
medal('work_done','色を編む者','魔法工房で属性を加工',[1,10,30],'rooms','node_workshop','bspd');
medal('rift_win','異界の踏破者','異界の裂け目の試練に勝利',[1,5,20],'rooms','ar_rift_prism','atk');
medal('altar_paid','代償の覚悟','代償の祭壇で供物を捧げる',[1,5,20],'rooms','node_altar','hp');
// Rare encounters are single-clear achievements; retain their old maximum perk reward.
for(const q of Object.values(RARE)) medal('rare_'+q.id,q.name+'の討伐',q.name+'を撃破',[1],'rooms',q.img,'luck',.03);
for(const q of BOSS_RARE)medal('rare_boss_'+q.id,q.name+'の討伐',q.name+'を撃破',[1],'combat',q.img,'atk',.03);
medal('rare_flee','異界からの帰還','放浪者から離脱成功',[1],'rooms','node_rift','spd',.03);
medal('clear3curse','呪いを越える者','カースを3つ以上持ってコースクリア',[1,3,8],'character','cu_heart','hp');
const ASCENSION = [
 {id:'hp',name:'強靭',desc:'敵の最大HP +25%',img:'ic_heart',factor:1.25,pts:2},
 {id:'count',name:'群勢',desc:'通常戦の敵数 +30%（最低1体増加）',img:'node_battle',factor:1.30,pts:3},
 {id:'bullet',name:'疾弾',desc:'敵の弾の速度 +20%',img:'b_accel',factor:1.2,pts:2},
 {id:'rate',name:'猛攻',desc:'敵の攻撃間隔カウント +20%速く進む（予告時間は維持）',img:'b_thunder',factor:1.2,pts:2},
 {id:'move',name:'疾走',desc:'敵の通常移動速度 +15%',img:'b_wind',factor:1.15,pts:1},
 {id:'damage',name:'破壊',desc:'敵の攻撃ダメージ +20%',img:'ic_bomb',factor:1.2,pts:3}
];
const ASC_LEGACY=ASCENSION.map(q=>q.id);
const ASC_TARGETS=[4,8,13,18,30];
for(const q of ASCENSION) medal('asc_mod_'+q.id,q.name+'の突破',q.name+'を有効にしてコースクリア',[1,3,8],'challenge',q.img,'gold0');
for(const n of [1,3,6]) medal('asc_level_'+n,'アセンション '+n,'基本試練'+n+'種以上でコースクリア',[1,3,8],'challenge','ic_trophy','hp');
// 絵の発見状態は md_番号で保存されているので、新項目は旧項目の後ろに追加。
medal('w_overworld','境界を越えし者','オーバーワールドをクリア',[1,3,8],'course','card_overworld','atk');
medal('h_overworld','混沌を生きる者','オーバーワールドを高難易度でクリア',[1,3,8],'course','card_overworld','atk');
medal('asc_overworld','外界の試練','オーバーワールドをアセンション1以上でクリア',[1,3,8],'challenge','card_overworld','gold0');
for(let l=1;l<=3;l++)medal('boss_overworld_'+l,'外界 第'+l+'層の覇者','オーバーワールドの第'+l+'層ボスを撃破',[1,5,15],'course','card_overworld','hp',1);
medal('char_ion','イオンの旅路','イオンでコースをクリア',[1,3,8],'character','hero_ion_cheer','hp');
medal('charhard_ion','イオンの伝説','イオンで高難易度をクリア',[1,3,8],'character','hero_ion','atk');
// 既存の実績番号をずらさないため追加試練・ポイント実績は末尾に置く。
ASCENSION.push(
 {id:'poor',name:'空の財布',desc:'初期所持金 -20',img:'ar_purse',pts:2,unlock:4},
 {id:'restless',name:'眠れない夜',desc:'休憩マスの回復量が半分（玉強化は同じ）',img:'ar_moon',pts:3,unlock:8},
 {id:'scarcity',name:'物価高騰',desc:'ショップの価格 +25%',img:'ar_coin',pts:3,unlock:8},
 {id:'narrow',name:'狭き門',desc:'戦闘の通常報酬は3択→2択、玉素材は4択→3択（専用の宝は維持）',img:'frame_rare',pts:4,unlock:13},
 {id:'silence',name:'契約なき旅',desc:'旅の契約が発動しない',img:'ar_book',pts:2,unlock:18},
 {id:'eliteworld',name:'精鋭の世界',desc:'全層の通常戦マスがエリート戦に変化（報酬は通常戦相当）',img:'node_elite',pts:6,unlock:18}
);
for(const q of ASCENSION.filter(q=>q.unlock))medal('asc_mod_'+q.id,q.name+'の突破',q.name+'を有効にしてコースクリア',[1,3,8],'challenge',q.img,'gold0');
for(const n of ASC_TARGETS)medal('asc_points_'+n,'試練の証 '+n,'アセンション '+n+'pt以上でコースクリア',[1,3,8],'challenge','ic_trophy','hp');
medal('asc_overworld_30hard','混沌の絶対者','オーバーワールドを高難易度・アセンション30ptでクリア',[1],'challenge','card_overworld','atk',.05);
// 実績で憶えた旅の契約。次の冒険で最大3枚を引き、クリア状況に応じて1～3枚取得。覚醒イオンのみ解放済み全契約を適用。
// 新規属性の既存実績番号を保つため末尾追加。
medal('wd_egg','卵の使い手','基本の卵で累計ダメージを与える',[500,5000,25000],'weapons','b_egg','bspd');
// 新しい玉の実績は末尾だけに増やし、既存の実績・セーブの順序を維持。
medal('wd_virus',BALLS.virus.name+'の使い手','基本のウイルスで累計ダメージを与える',[500,5000,25000],'weapons','b_virus','bspd');
const OMENS = {
 twin:{name:'双星の誓い',img:'omen_twin',key:'w_forest',tier:1,good:'初期玉を異なる候補から2個選ぶ'},
 focus:{name:'一筆の魔法',img:'omen_focus',key:'fuse',tier:1,good:'初期玉がLv3で始まる'},
 blast:{name:'火花の祭儀',img:'omen_blast',key:'bombuse',tier:1,good:'各戦闘の爆弾 +1・爆弾威力 +25%'},
 trader:{name:'旅商人の証書',img:'omen_trader',key:'visit_shop',tier:2,good:'初期所持金 +70'},
 spectrum:{name:'七色の星図',img:'omen_spectrum',key:'fourcolor',tier:1,good:'所持する異なる玉の属性1種ごとに威力 +3%（最大24%）'},
 solitary:{name:'孤高の旅路',img:'omen_solitary',key:'bossno',tier:1,good:'玉が2個以下の間、玉の威力 +25%'},
 supplies:{name:'旅支度の贈り物',img:'omen_supplies',key:'asc_points_8',tier:1,good:'一般アーティファクトをランダムで1つ所持して出発'},
 herbal:{name:'薬師の帳',img:'omen_herbal',key:'visit_rest',tier:2,good:'鑑定済みの回復の薬を1つ持ち、所持する薬1個ごとに玉の威力 +8%（最大24%）'},
 forms:{name:'形の継承',img:'omen_forms',key:'evo',tier:2,good:'形Ⅱ・Ⅲの玉の威力 +20%・40%'},
 forge:{name:'錬成の余熱',img:'omen_forge',key:'ultimate',tier:1,good:'各層の最初の合成で完成玉 Lv+1'},
 nurture:{name:'若葉の教え',img:'omen_nurture',key:'wd_seed',tier:1,good:'Lv1・2の玉の威力 +35%'},
 recall:{name:'帰る軌跡',img:'omen_recall',key:'wd_rang',tier:1,good:'戻る主玉は速度1.5倍、手元に戻ると即再装填'},
 still:{name:'静寂の射手',img:'omen_still',key:'wd_laser',tier:1,good:'静止して撃つ主玉の威力 +30%'},
 ember:{name:'最後の火種',img:'omen_ember',key:'closecall',tier:1,good:'HP35%以下で撃つ主玉の威力 +35%'},
 parry:{name:'返しの火花',img:'omen_parry',key:'dodge',tier:2,good:'3回のジャスト回避ごとに爆弾 +1（戦闘中2回まで）'},
 gale:{name:'風渡りの足跡',img:'omen_gale',key:'wd_wind',tier:1,good:'回避時、近くの敵を威力12の衝撃波で攻撃（2秒間隔）'},
 rhythm:{name:'星の拍節',img:'omen_rhythm',key:'combo200',tier:1,good:'50HITごとに金貨 +5（戦闘中4回まで）'},
 link:{name:'連なる灯',img:'omen_link',key:'killchain',tier:1,good:'連鎖撃破の標的をさらに1体追加（最大3体）'},
 venom:{name:'毒雨の約束',img:'omen_venom',key:'dot',tier:2,good:'玉の毒・燃焼など継続ダメージ +35%'},
 mason:{name:'石壁の贈り物',img:'omen_mason',key:'wd_quake',tier:1,good:'壁を壊したときの補助アイテム出現率 +20ポイント'},
 apothecary:{name:'薬草の知恵',img:'omen_apothecary',key:'wd_vamp',tier:1,good:'鑑定済みの速さの薬と氷の薬を持って出発（空き枠まで）'},
 chemist:{name:'薬商の天秤',img:'omen_chemist',key:'wd_poison',tier:1,good:'店の薬が通常価格から35%引き'},
 restraint:{name:'封じた火薬',img:'omen_restraint',key:'no_bomb',tier:1,good:'爆弾を置くまで主玉の威力 +30%（各戦闘）'},
 untouched:{name:'無傷の祝福',img:'omen_untouched',key:'nodmg',tier:2,good:'無傷で勝利するとHP 6回復'},
 salvage:{name:'拾い集める者',img:'omen_salvage',key:'wins',tier:2,good:'勝利時、倒した敵1体につき金貨 +1（最大20）'},
 choice:{name:'運命の余白',img:'omen_choice',key:'chest',tier:2,good:'戦闘報酬の候補が1枚増える'},
 inn:{name:'暖炉の記憶',img:'omen_inn',key:'boss_glacier_1',tier:1,good:'休憩を終えると金貨 +18（回復・強化のどちらでも）'},
 pilgrim:{name:'寄り道のしるべ',img:'omen_pilgrim',key:'visit_event',tier:2,good:'イベントを終えると金貨 +12'},
 trophy:{name:'折れ角の杯',img:'omen_trophy',key:'elitewin',tier:2,good:'各層最初のエリート勝利で金貨 +35'},
 dawn:{name:'夜明けの旅支度',img:'omen_dawn',key:'allclear',tier:2,good:'次の層に進むごとに金貨 +30'},
 reserve:{name:'余白の袋',img:'omen_reserve',key:'wd_grav',tier:1,good:'所持玉が3個以上なら追加の玉1個ごとに小玉 +1（最大3）'},
 shapeseed:{name:'異形の種',img:'omen_shapeseed',key:'work_done',tier:2,good:'初期玉の候補に形玉を1つ追加'},
 collector:{name:'蒐集家',img:'omen_collector',key:'kill',tier:2,good:'通常戦・エリート・途中ボスの3勝ごとに玉素材 +1。最終・裂け目・オーバーワールド第3層ボスは対象外。'}
};
// Display-only true names. The Japanese name remains the stable encounter/chant/achievement key.
// Codepoints 03..1B are basic signs; 1C..21 are unvoiced existence marks:
// 1C 異相 (form), 1D 融合 (fusion), 1E 時間 (time), 1F 逆転 (inversion), 20 概念 (concept), 21 終端 (termination).
// Sound-bearing signs represent their own syllabic units, never a substitution alphabet.
// IPA and Japanese kana are recording aids, not the language's writing system.
const OUTER_SOUND_VALUES=[
 [0xE200,'i','イ'],[0xE202,'on','オン'],[0xE203,'ɑʔ','アッ'],[0xE204,'ɯ','ウ'],[0xE205,'ə','ァ'],[0xE206,'ɛ','エ'],[0xE207,'ɔ','オ'],
 [0xE208,'ŋɑ','ンガ'],[0xE209,'qɑ','クァ'],[0xE20A,'ħy','フュ'],[0xE20B,'ǃɑ','カッア'],[0xE20C,'çi','ヒィ'],[0xE20D,'ɬe','ルェ'],[0xE20E,'ʕə','ァル'],[0xE20F,'ʃɛ','シェ'],[0xE210,'ʈʰɑ','タァ'],[0xE211,'ɲə','ニャ'],[0xE212,'ɓɑ','バ'],[0xE213,'χɔ','ホォ'],[0xE214,'sɯ','ス'],[0xE215,'tʼu','トゥ'],[0xE216,'mɯ','ム'],[0xE217,'ɾɑ','ラ'],[0xE218,'ky','キュ'],[0xE219,'ɡʲɑ','ギャ'],[0xE21A,'n̩','ン'],[0xE21B,'ǀɛ','ティェ']
];
const OUTER_SOUNDS=OUTER_SOUND_VALUES.map(([cp,ipa,kana],i)=>({id:String(i+1).padStart(2,'0'),glyph:String.fromCharCode(cp),ipa,kana}));
const OUTER_ALPHABET=Object.fromEntries(OUTER_SOUNDS.map(q=>[q.id,q.glyph]));
const outerRead=glyph=>{const units=Array.from(glyph).map(g=>OUTER_SOUNDS.find(q=>q.glyph===g)).filter(Boolean);return {reading:units.map(q=>q.ipa).join('·'),kana:units.map(q=>q.kana).join('・')};};
const OUTER_MARK_GROUPS=[{name:'共通',marks:['存在','異相','融合','時間','逆転','概念','終端']},{name:'上位・エリート',marks:['浸蝕','屈相','残滓','共生','相克','縁起']},{name:'極位・ボス',marks:['胎動','彼我','万相','理','始原','寂滅']}];
const OUTER_MARKS=Object.fromEntries(OUTER_MARK_GROUPS.flatMap(q=>q.marks).map((name,i)=>[name,String.fromCharCode(i===0?0xE201:0xE21B+i)]));
// Lexical roots are recurring sounds with process/relational meanings, not a one-to-one translation of Earth nouns.
// Grammatical uses were historically grammaticalized from common roots (see notes/outer-language-spec.md).
const OUTER_ROOT_DATA={
 0:['此の結び','発声している存在の局所的なまとまりを指す'],2:['持続','境界が変わっても連続性が保たれる'],
 3:['遷移','一つの在り方から別の在り方へ移る'],4:['界','二つのまとまりが互いに区別される輪郭'],5:['膜','接するものを分けながら通過させる層'],6:['反響','現象が別の場所でふたたび応じる'],7:['包内','別のまとまりを内に含む'],8:['生起','新たなまとまりが生じる'],9:['凝相','ゆらぐ状態が硬く定着する'],10:['明滅','明るさや波が現れたり失われたりする'],11:['断裂','連続していたものが切れる'],12:['流転','境を越えながら伝わる'],13:['織結','複数の関係が編み合わさる'],14:['重合','異なるまとまりが同じ場所や状態を共有する'],15:['映相','ある状態が別の場所で似た形を取る'],16:['圧','ある状態が別の状態に偏りを与える'],17:['散在','一つの関係が複数の場所に分かれて在る'],18:['脱相','古い状態の輪郭を脱ぎ捨てる'],19:['温差','熱・運動の偏りが変わる'],20:['残痕','現象そのものが去っても関係の痕が残る'],21:['異化','別の性質へ変わる'],22:['回帰','現れた状態が再び戻る'],23:['開展','まとまりが周囲へ広がる'],24:['沈入','別の状態やまとまりの内へ引き込まれる'],25:['解離','一つのまとまりとして保てなくなる'],26:['反位','関係の向きが反対へ転じる'],27:['結縁','離れたまとまりの間に関係が生じる']
};
const outerGlyph=ns=>String.fromCharCode(...ns.map(n=>0xE200+n));
const OUTER_ROOTS=Object.entries(OUTER_ROOT_DATA).map(([n,[gloss,meaning]])=>{const glyph=outerGlyph([+n]);return {glyph,gloss,meaning,...outerRead(glyph)};});
const outerAnalysis=signs=>signs.map(n=>OUTER_ROOT_DATA[n]?.[0]||Object.keys(OUTER_MARKS).find(k=>OUTER_MARKS[k]===outerGlyph([n]))).filter(Boolean);
const outerPhrase=ns=>outerGlyph(ns);
const OUTER_LEXICON=[
 {signs:[0,2],meaning:'このまとまりが続く。自己を指す名の原型'}, {signs:[12,27],meaning:'互いへ伝わる関係（声・知らせ・言語）'},
 {signs:[4,3],meaning:'界を越えて形が変わる'}, {signs:[27,13],meaning:'成立した関係を編み直す'}, {signs:[14,17],meaning:'重なったまま別々の場所に在る'},
 {signs:[20,2],meaning:'痕だけが保たれる'}, {signs:[10,15],meaning:'光の形が別の場所に映る'}, {signs:[7,12],meaning:'内に含まれた流れ'},
 {signs:[4,20],meaning:'消えた輪郭の痕'}, {signs:[24,25],meaning:'入り込んで解けていく'}, {signs:[6,22],meaning:'応答が回帰する'},
 {signs:[8,7],meaning:'内側から新しいまとまりが生じる'}, {signs:[9,18],meaning:'定着した輪郭が脱ぎ捨てられる'}, {signs:[11,23],meaning:'断裂が周囲に広がる'},
 {signs:[16,2],meaning:'偏りが保たれる'}, {signs:[26,14],meaning:'反対の状態が同時に重なる'}, {signs:[5,3],meaning:'膜を通過する'}, {signs:[17,27],meaning:'離れた場所が関係で一つになる'}
].map(q=>{const glyph=outerPhrase(q.signs);return {...q,glyph,...outerRead(glyph)};});
const OUTER_GRAMMAR={
 name:outerPhrase([12,27]), nameMeaning:'互いへ伝わる関係',
 origin:'この世界では境界や時の向きが固定されない。住人は互いの状態を確かめ合うために、短い響きの連なりで関係を伝え始めた。痕跡を残す必要から文字が生まれ、音を表す字と、存在が獲得した意味を記す置き字が分かれた。',
 phonology:'27の音節字は、27の区別できる音の単位を記す。単位には声・息・クリック・鼻音などの違いがある。語根は1〜3音節を中心に、複合語では連続する。隣り合う母音は別の音節のまま。置き字は音節にも強勢にもならない。',
 morphology:'語根は状態や関係を指し、名詞・動詞の区別を固定しない。複合語は前の語根が後の語根を限定する。名前はこの複合語に、獲得した意味の置き字を加えたもの。',
 syntax:'文は〈基点—関係が及ぶ場所—どんな状態か—その状態の現れ方〉の順が基本。基点は「此の結び」、関係先は「結縁」、場所は「界」の後置標識で示す。',
 aspect:'時の流れは一方向とは限らないため、過去・未来よりも持続（on）・回帰（mɯ）・残痕（sɯ）・まだ確かめられない状態を区別する。これらは文末の標識に転じた語根。',
 negation:'解離を表す ɡʲɑ が述語の前に来ると、その関係が成立しないことを示す。遷移を表す ɑʔ が文末に置かれると、状態が未確定かを問いかける。',
 writing:'音節字の列は声として発音される。置き字は意味を持つ書記要素で、個々の存在が獲得した関係を名に刻む。語の種類・社会的地位・音の高さを示す記号ではない。',
 particles:[{glyph:outerPhrase([0]),meaning:'基点・発話の此のまとまり'},{glyph:outerPhrase([27]),meaning:'結縁・関係先を示す（後置）'},{glyph:outerPhrase([4]),meaning:'界・場所を示す（後置）'},{glyph:outerPhrase([2]),meaning:'持続（文末）'},{glyph:outerPhrase([22]),meaning:'回帰（文末）'},{glyph:outerPhrase([20]),meaning:'残痕からの観測（文末）'},{glyph:outerPhrase([25]),meaning:'不成立（述語前）'},{glyph:outerPhrase([3]),meaning:'未確定の問い（文末）'}],
 examples:[
  {parts:[[0],[5,27],[14],[2]],meaning:'こちらのまとまりは膜と重なりつづけている。',analysis:'基点／膜+結縁／重合／持続'},
  {parts:[[0],[4,3],[22]],meaning:'こちらの界の遷移が回帰している。',analysis:'基点／界を越える／回帰'},
  {parts:[[5,4],[25,2],[20]],meaning:'膜の界に持続が成立しないことが、痕から観測される。',analysis:'膜+場所／否定+持続／残痕'},
  {parts:[[0,27],[21],[3]],meaning:'こちらとの結びつきは異化しているのか。',analysis:'基点+結縁／異化／未確定の問い'}
 ].map(q=>({...q,glyph:q.parts.map(outerPhrase).join(' '),reading:q.parts.map(ns=>outerRead(outerPhrase(ns)).reading).join(' / ')}))
};
const OUTER_NAME_SIGNS={
 '晶膜の漂流者':[9,28,5,3], '歩く境界線':[4,31,3],
 '反芻する花骨':[8,29,9,22], '反響の獣':[6,28,18], '殻の中の海':[7,29,12], '擬態する光藻':[10,28,8,15],
 '根の再編者':[8,29,13], '羽眼の聖王':[10,28,15,17], '結晶膜の伯爵':[9,28,5,15], '透骨の盲竜':[9,28,10,25],
 '標本の黄金王':[9,29,7,20], '包根の番人':[7,29,8,13], '逆温の長老':[19,31,26], '晶鱗の氷竜':[9,28,19,5],
 '冷炎の角王':[19,31,10,21], '小鬼の群体長':[17,29,8,27], '湾曲する使者':[16,31,3,21], '胞艦の船長':[7,29,17,12],
 '崩壊の法則':[11,32,25], '時間の抜け殻':[18,30,20], '因果の結び目':[27,32,13], '忘却の穴':[24,33,20,25],
 '異化したウロボロス':[22,30,22,18], '重力のアトラス':[16,32,23], '影となったナルキッソス':[15,31,25], '神話の断片群体':[17,29,21,14],
 '殻を追う巨蟹':[18,36,22,2], '潮を抱く軟体':[7,34,12,2], '砂を産む蠍':[9,35,8,23], '眠り続ける妖精':[26,38,7,2],
 '熱を喰む花冠':[19,34,24,8], '空を折る巡礼':[4,35,13,3], '影を縫うもの':[15,39,27,13], '声だけの群生':[6,37,17,14],
 '空を掴む古木':[8,34,13,23], '内側を失った宝箱':[7,36,25,4], 'ほどけ続ける隊長':[13,36,25,2], '霜を辿る狼':[9,35,5,15], '燃え尽きた尾':[10,36,20,25], '息を喰らう番犬':[7,34,19,2], '軌道を抱くクラゲ':[17,37,12,22], '重さを抱く巨人':[16,35,25,2], '笑いを忘れた道化':[15,36,25,6], '膜の裏で育つもの':[5,38,8,24], 'ほどけない因果':[27,39,14,2],
 '膜の捕食者':[5,34,24,25], '屈折する旅人':[10,35,3,21], '上書きされた記憶':[20,36,14,21], '群体の王':[17,37,27,14],
 '相反する存在':[21,38,26,2], '運命の織り手':[27,39,13,8],
 '混生の母胎':[14,40,8,29,7], '境界の脱皮者':[4,41,18,31,3],
 '異相の王冠':[21,42,17,28,15], '生存圧の化身':[16,43,2,32,21],
 '名付けられぬ原初':[25,44,8,32,4], '事象の終端':[20,45,25,33,24],
 '庇護の残響':[7,37,41,27], 'かつての庇護者':[7,37,27], '白無垢':[11,45,25],
};
const OUTER_NAMES=Object.fromEntries(Object.entries(OUTER_NAME_SIGNS).map(([name,signs])=>{const glyph=outerGlyph(signs);return [name,{glyph,system:'outer',meaning:name,etymology:outerAnalysis(signs).join('・'),...outerRead(glyph)}];}));
// Distinguished elders, spellcasters, civic leaders and old-world titles bear Nevra true names.
const NEVRA_TRUE_NAMES={
 '百指の時織師':['rɯŋ rakh','忘れられた時間の縛り'],
 '黒羽の戴冠者':['ɬæŋ vael','大いなる聖なる羽音'],
 '仮面の魔導書':['ish søl','鏡の円環結界'],
 '四つ眼の術師':['ora vøŋ','流転する核'],
 '禁呪の放浪者':['neth ɬə','影の禁じられた境界'],
 '古い森の悪魔':['neth orva','目覚める影'],
 '知恵のあるフクロウの王':['esh neri','古き星'],
 '水晶の大魔導士':['thal mər','石の消えぬ残響'],
 'コウモリ伯爵':['neth thur','静かな影'],
 '黄金のファラオ':['umer ŋær','砂に刻まれた運命'],
 '氷の女王':['khai vael','大いなる氷'],
 '吹雪の老魔導士':['khai neri','古き氷'],
 '溶岩の角魔王':['zar vael','大いなる炎'],
 '土星の魔女':['esh rakh','縛る星'],
 'ブラックホールの使者':['ora kɯl','核の閉ざされた深層'],
 '双子の魔女':['ish en','鏡たち'],
 '仮面の奇術師':['ish khel','裂ける鏡'],
 // 古い交易圏から受け継いだ儀礼名。語順は主語彙＋修飾、または「A na B」（BのA）。
 '森の古木ドルイド':['næv na nash','根の底のことば'],
 '花の女王':['læm vael','大いなる花'],
 '宝石商の魔導士':['tæl na bær','宝石の取引'],
 '蛇使いの魔女':['shør rakh','縛られた蛇'],
 '砂あらしの主':['khəŋ na umer','砂の風'],
 '雪の妖精の女王':['møra shel','冷たい光'],
 '二面の仮面師':['kæm mel','返し映す面'],
 '歩く小聖堂':['hal na gæra','儀礼の家'],
 'つららの妖精姫':['khai meni','小さな氷'],
 '合わせ鏡の妖精':['møra mel','返る光'],
 // 古い地域の首長・守り手、または世代を越えて受け継がれる称号。
 '小悪魔の頭目':['næv na neth','影のことば','title'],
 '千年の大木':['nash na rɯŋ','忘れられた時の根'],
 'トカゲ人の槍隊長':['pøt neri','古き道','title'],
 'ミイラ兵の隊長':['ŋær na velin','眠りに刻まれた運命','title'],
 '怒れる雪男':['dær na khai','氷の食物','title'],
 'いたずらインプ団長':['tæl na zar','炎の取り引き','title'],
 'キノコの王さま':['hal na dær','食の住まい','title'],
 '星読みの賢者':['ŋær na esh','星に刻まれた運命','title'],
 'ミイラの番人':['hal na velin','眠りの住まい','title'],
 '雪だるま大王':['møra na khai','氷の光','title'],
 '雪男の長老':['pøt na khai','氷の道','title'],
 '鍛冶屋の魔法使い':['sɯl neri','古き炉','title'],
 '小鬼の親分':['tæl na neth','影の取り引き','title'],
 '宇宙人の船長':['pøt na esh','星の道','title'],
 // 群れの長・母や王に、古い土地の住人が授けた呼称。言葉を話さぬ種にも伝わる。
 '吸血コウモリの長':['ɬæŋ na zəŋ','夜の聖なる羽音','title'],
 '白銀のオオカミ':['mər na khai','氷の消えぬ残響','title'],
 '光るスライムの母':['møra na mira','命の光','title'],
 '隕石のゴーレム王':['søl na esh','星の円環結界','title'],
 '石頭の騎士':['thal na gæra','祈りの石','title'],
 '鐘鳴らしの番人':['døɬ na pøt','道の鐘','title'],
 '蝋燭の修道鳥':['gæra na tɯn','残り火の祈り','title'],
 '宇宙人の科学者':['məl na ora','核を見つめる者','title'],
 '笑う仮面の道化':['kæm na næv','ことばの面','title'],
 '黒い樹皮の呪い師':['ves na nash','根の底の呪い'],
 '盲目の祈り手':['gæra thur','静かな祈り'],
 '呪われた神官':['ɬor rakh','縛られた司祭'],
 '包帯の魔女':['ves na ɬə','禁じられた境界の呪法'],
 '弔いの鐘つき':['døɬ na velin','眠りの鐘'],
 '焼けた修道士':['ɬor zura','灼けた司祭'],
 '灰の司祭':['ɬor na tɯn','残り火の司祭'],
 '虚空の神官':['ɬor na kɯl','閉ざされた深層の司祭'],
 // 古い交易圏に由来する職名・種族名。現代の住民にも受け継がれ、同じ個体が生き続けているとは限らない。
 '宝石みがきの見習い':['bær meni','小さな宝石'],
 'きのこの番人':['dær dar','食を分ける者'],
 'つぼの魔法使い':['nəm tæl','つぼの取り引き'],
 '霜の見習い':['khai ɬen','氷に文字を記す者'],
 'ガラス職人':['ish sæl','鏡を磨く者'],
 // Antedating any individual title: everyday celestial/species nouns used in the astronomy of Nevrā.
 // Keep these common names in the encyclopedia; combat continues using the familiar Japanese label.
 '黒い星':['esh bøsh','黒い星','common'],
 '化石の星座':['tæŋ na dren','化石の星座','common'],
 '黒いほうき星':['ɬæru bøsh','黒いほうき星','common'],
 '星座の獣':['gɯr na tæŋ','星座の獣','common'],
 '十二星座の獣':['gɯr na tæŋ pæz','十二星座の獣','common'],
 // Ordinary astronomical terms and a few transparent inherited titles. The Japanese battle name stays in use.
 '小さな衛星':['sæŋ meni','小さな衛星','common'],
 '小惑星':['tɯra meni','小さな惑星','common'],
 'ほうき星呼び':['dɯr na ɬæru','ほうき星を呼ぶ者','common'],
 '星の羊飼い':['sæɬ na esh','星の羊飼い','common'],
 'またたく核':['ora vesh','またたく核','common'],
 '軌道の王':['vɯr na ren','巡るものの王','common'],
 '星くずのクジラ':['ɬuŋ na esh','星のクジラ','common'],
 '地底の盲目竜':['græm na kɯl','深層の竜','common'],
 '氷の竜':['græm na khai','氷の竜','common'],
 '火の鳥':['fæl na zar','火の鳥','common'],
 '鏡みがき':['sæl na ish','鏡を磨く者','common'],
 'ガラス文字の見習い':['ɬen meni na ish','鏡の文字を記す見習い','common'],
 '月うさぎ':['sər na yɯl','月うさぎ','common'],
 '星雲クラゲ':['mæl na vesu','星雲クラゲ','common'],
 '星雲なめくじ':['ɬim na vesu','星雲なめくじ','common'],
 '燃えさしの女王':['vɯr na tɯn','燃えさしの女王','common'],
 // Regionally recognizable natural phenomena and creature descriptions; not invented personal histories.
 '目玉の果実':['dæŋ na mɯr','眼の果実','common'],
 '仮面の鹿':['ræn na kæm','仮面の鹿','common'],
 '骨翅の蛾':['fɯsh na thar na kɯm','骨の翼を持つ蛾','common'],
 '黒水晶のかたまり':['bær bøsh','黒い結晶','common'],
 '深淵の目':['mɯr na kɯl','深淵の眼','common'],
 '塩の像':['thalæn na sɯm','塩の像','common'],
 '沈んだ王の影':['neth na vɯr dɯm','沈んだ王の影','common'],
 '日だまりの精':['shæl na møra na səvər','太陽の光の精','common'],
 '氷の棺':['vɯm na khai','氷の棺','common'],
 'オーロラ魚':['moɬ na shelən','オーロラの魚','common'],
 '雪のひとだま':['lɯm na sæn','雪のひとだま','common'],
 'なだれの化身':['shæl na sænɯr','雪崩の化身','common'],
 '溶岩の心臓':['bɯr na zær','溶岩の心臓','common'],
 '硫黄のかたまり':['sɯk','硫黄のかたまり','common'],
 '火のひとだま':['lɯm na zar','火のひとだま','common'],
 'けむり鳥':['fæl na dɯv','煙の鳥','common'],
 '鎖つきの獣':['gɯr rakh','縛られた獣','common'],
 '星くずクラゲ':['mæl na dɯn na esh','星くずクラゲ','common'],
 '響きの雲霊':['shæl na sor na mər','響きの雲霊','common'],
 '形なき深淵':['kɯl nør','形のない深淵','common'],


};
// Use the canonical chant encoder in the game. This identical alphabet fallback supports core-only tools/tests.
const NAME_NEVRA_MAP='a e i o u b d f g h k l m n p r s t v y z sh th kh ch sep æ ø ə ɯ ŋ ɬ'.split(' ');
const encodeTrueName=s=>root.CHANT?.NEVRA.enc(s)??s.replace(/-/g,'').replace(/sh|th|kh|ch|[a-zæøəɯŋɬ]|[=·]/g,k=>String.fromCharCode(0xE100+(NAME_NEVRA_MAP.indexOf(k)<0?25:NAME_NEVRA_MAP.indexOf(k))));
// 衝突によって鏡へ取り込まれたネヴラ界の住人だけ。共通エリート、旅人、正体不明の者は含めない。
const MIRROR_NATIVE_NAMES=new Set(['双子の魔女','仮面の奇術師','合わせ鏡の妖精','ガラス職人','笑う仮面の道化','鏡みがき','ガラス文字の見習い']);
const isMirrorNative=name=>MIRROR_NATIVE_NAMES.has(name);
function mirrorRead(source){
  // 連字を分割せず、文字列ではなく音素の並びを反転する。長母音も一まとまりとして維持。
  const atoms=source.toLowerCase().replace(/-/g,'').match(/sh|th|kh|ch|[a-zæøəɯŋɬ]|[=·]|\s/g)||[];
  const glyph=atoms.slice().reverse().map(k=>/\s/.test(k)?' ':String.fromCharCode(0xe140+Math.max(0,['=','·'].includes(k)?25:NAME_NEVRA_MAP.indexOf(k)))).join('');
  const ph={y:'j',sh:'ʃ',th:'θ',kh:'x',ch:'tʃ',r:'ɾ'}, vowels='aeiouæøəɯ';
  const spoken=[];
  for(let i=0;i<atoms.length;i++){
    const k=atoms[i],n=atoms[i+1];if(k==='='||k==='·')continue;
    if(vowels.includes(k)&&n===k){spoken.push(k+'ː');i++;continue;}
    if(k==='a'&&n==='i'||k==='e'&&n==='i'){spoken.push(k,'i̯');i++;continue;}
    spoken.push(ph[k]||k);
  }
  // 語末が先頭に移る写しの反転形。対応が残る語彙に限る観測記録。
  return {glyph,system:'mirror',reading:spoken.reverse().join(''),source};
}
function nameScript(name){name=String(name??'');if(Object.hasOwn(OUTER_NAMES,name))return OUTER_NAMES[name];if(Object.hasOwn(NEVRA_TRUE_NAMES,name)){const [reading,meaning,kind]=NEVRA_TRUE_NAMES[name];return isMirrorNative(name)?{...mirrorRead(reading),meaning,kind}:{glyph:encodeTrueName(reading),system:'nevra',reading,kana:root.CHANT?.NEVRA.read(reading),meaning,kind};}return {glyph:name,system:null};}
// Shared gameplay display convention: all assigned native names use their existing script.
// The mirror translation preference is retained; the dictionary always keeps the original.
function gameNameScript(name,translate=false){const q=nameScript(name);return q.system==='mirror'&&translate?{glyph:String(name??''),system:null}:q;}


// 長く世界を歩いてきた観察者の記録。戦闘情報の NOTE とは分け、未発見の図鑑には出さない。
const EN_FLAVOR = {
  en_forest_shot:"杖の先のどんぐりは、魔法の腕前よりも入手の難しさで選ばれる。リスの多い森ではなおさらである。",
  en_forest_rush:"落ち葉を集めて寝床とする。風の強い森では、自分で歩くより寝床ごと移動することの方が多い。",
  en_forest_mossling:"頭の苔は湿気を保つが、日陰を好む。私の机に置いた苔は、三日と持たなかった。",
  en_forest_sporer:"眠るたびくしゃみをする。寝床の近くに生えるきのこは食べられるが、ひどく湿っている。",
  en_forest_acornguard:"拾ったどんぐりは一つずつ数える。数の合わぬ日は念入りに数え直すが、そのたびに少しずつ減ってゆく。",
  en_forest_leafling:"主人のいない使い魔は、木の実一つで人に従う。小さな身体で到底運べぬ物まで引き受ける。",
  en_forest_boar:"落ちた木の実を探すのに、森を掘り返す音が絶えなかった。今は罠の鳴る音ひとつで、辺りが静まり返る。",
  en_forest_flower:"森に光が降り注いだ頃は、花の周りに小虫が集まった。今は口を開けた花の下に、小さな羽ばかりが落ちている。",
  en_forest_shroomdancer:"雨が上がると、代々同じ踊りを披露する。誰に習ったのか尋ねてみたが、その名は一つも返ってこなかった。",
  en_forest_vinesprite:"雛の巣をよく編んでくれた。代々同じ枝に巣が掛かるというのに、ここしばらく鳴き声を聞いていない。",
  en_forest_sapslug:"樹液を一日中舐めている。私も試したが、木の香りが口に残ってなかなか取れなかった。",
  en_forest_honeybee:"蜜を少し分けてもらったことがある。あれだけ大事そうに運んでいた割には、さほど甘くなかった。",
  en_forest_mosstortoise:"代々の亀が通った泉は、もう涸れている。苔を載せた小さな足跡だけが、今もその縁に続く。",
  en_forest_pollenpipe:"花粉を遠くへ吹くのは、仲間の居場所を確かめる合図。最近の森では、どこからも返事が聞こえない。",
  en_forest_imp:"迷った子の笑い声を集める悪魔。木々のあいだで幾度も聞こえる笑い声が、皆同じ息継ぎをする。",
  en_forest_treant:"長く眠る根元で、私は幾度も休んだ。火事のあと歩き出した大木は、もといた土地の土をまだ抱えている。",
  en_forest_barkwitch:"森の医者たちと病木を治す旅に出た。代々刻まれた病名をすらすらと読むのに、自分の名を答えられぬ者がいた。",
  en_forest_rootcrawler:"埋められた手に木の根が絡みついた。掌に残る土の跡は、陽の当たる場所に出ても容易に落ちない。",
  en_forest_rotgiant:"冬を越せぬ葉が静かに朽ちる場所に生まれた。散ることを忘れた葉を、巨人の身体はいつまでも引き留める。",
  en_forest_maskdeer:"森の神に鹿の面を献じる習わしがあった。その面を拾った鹿は、角が伸びても面を脱ぐことがない。",
  en_forest_eyefruit:"木々が互いの芽吹きを見守るために実った目。森の木が次々と枯れる間も、まばたきを許されなかった。",
  en_forest_oldwarden:"墓標の並ぶ土地で育った木。既に墓標のない根元には、花を置く場所だけが一つずつ残されている。",
  en_forest_ashmoth:"灰に覆われた木で羽化する蛾。羽根に浮く白い筋は、幼虫が食べた葉の葉脈に似ている。",
  en_forest_hollowknight:"森と村の境で交わされた誓いを記す碑がある。村が失われた後も、騎士の鞘には抜くことのない剣が納められている。",
  en_cave_shot:"水晶の面は曇りがなく、魔術師たちは鏡にも使う。腕のよい者ほど杖を磨く時間が長いという。",
  en_cave_rush:"天井の雫を嫌い、頭巾を何枚も重ねる。あまり水を弾かぬ布である。",
  en_cave_gemapprentice:"馴染みの宝石商の若い見習いは、値札を揃えるのが得意らしい。並ぶ石はどれも同じ値段である。",
  en_cave_dripcaller:"天井から落ちる雫に声を合わせる。よい歌い手ほど水滴の多い場所を好むが、選べる拍子は少ない。",
  en_cave_lanternmole:"暗闇を歩くのに灯りは必要ない。小さなランタンは、後ろを歩く者のためのものらしい。たいてい足元までは届かない。",
  en_cave_crystalwisp:"皆の寝床を照らす役目を持つ。きれいな石の近くに寝床が集まるのは、彼らがそこを離れたがらないためである。",
  en_cave_bats:"洞窟の仲間は鳴き声で互いを数える。崩落のあった場所では、足りない声を探して輪を描く。",
  en_cave_slime:"鉱山から流れ込む光を溜めて育った。暗い坑道に戻されると、しぼむまで光を分け続ける。",
  en_cave_glowworm:"暗闇に住む地虫は、光る仲間を目印に旅をする。いくつもの灯が消えた道を後戻りできない。",
  en_cave_stalaguard:"坑道の落盤を防ぐために立っていた番兵。閉山後も落ちた石を一つずつ元の位置へ戻している。",
  en_cave_echobat:"群れが鳴くと同じ声で返事をする。今は自分の声の反響だけを追っている。返事がないことに気づいているかは分からない。",
  en_cave_oreeater:"鉱石の味を覚えると、他の食べ物を受け付けなくなる。豊かな鉱脈の跡に、痩せ細った個体が残る。",
  en_cave_gemspitter:"口の中で育つ結晶を仲間と交換する風習があった。今ではよそ者が近づくだけで、集めた結晶を吐き出す。",
  en_cave_mushkeeper:"昔は鉱山の食卓で籠を分けてもらった。今の番人も、祖父の代から使っている籠を空の席へ置いていた。",
  en_cave_mimic:"坑夫が宝を持ち帰るために使った箱。蝶番の内側には、空箱を開けさせまいとした爪の跡がある。",
  en_cave_lizard:"地上で追われた民が暗闇に潜り、世代を重ねた。彼らの言葉には、朝という言葉だけが残されていない。",
  en_cave_blindmonk:"昔、この教団の祈り手と坑道を歩いた。閉じた目で声を辿る教えは残ったが、今では己の反響にも頭を垂れる。",
  en_cave_chainminer:"かつて坑夫たちの足首を繋いだ鎖。その留め具は壊れているのに、坑道の中で鎖を引きずる音がする。",
  en_cave_deepeye:"地底を掘った者を見返す目を見た、という古い記録がある。土を覆うたび岩のさらに奥で増えたと記されている。",
  en_cave_bonelamp:"帰らぬ仲間のため、坑道に灯を残す風習があった。油のない今では、拾った骨を灯芯にしているものがいる。",
  en_cave_shardwraith:"落盤した坑道から見つかった結晶には、坑夫の姿が映る。面が割れるたび、出口を指す手が増える。",
  en_cave_cryingstone:"地下水を引き上げるため彫られた像。水脈が絶えたあとも、目から出る水だけは枯れなかった。",
  en_cave_tunnelmaw:"崩落で閉ざされた坑道が、生きた者を求めて口を開けた。噛み砕く岩の音は、閉じ込められた者たちの返事に似る。",
  en_cave_darkcrystal:"鉱山を照らすために育てられた結晶が、長い苦役を吸い込んで黒くなった。いまでは光が当たっても反射しない。",
  en_desert_shot:"ターバンには百通りの巻き方があるという。砂漠で見かける魔法使いの多くは、三通りほどで一年を過ごす。",
  en_desert_rush:"三日月の夜に踊る風習がある。月の欠けぬ夜には、砂の上に三日月を描いて踊る。",
  en_desert_sandscribe:"砂の文字は風とともに消える。間違いを書き直すのではなく、次の風を待つことも作法の一つである。",
  en_desert_jarmage:"つぼ市の馴染みの店には、売り物をかぶる若い魔法使いがいる。つぼには値札があるが、魔法使いにはない。",
  en_desert_dunehopper:"並んだ足跡の間隔が広いほど、群れの中で尊ばれる。風の多い土地では、足跡を自慢できる時間は短い。",
  en_desert_sunwisp:"日だまりを寝床にする。夕暮れにはより暖かな砂を選んで移動するが、夜になると皆同じ場所へ戻る。",
  en_desert_scorpion:"草に宿る夜露を舐めるサソリが、砂の上にいくつもいた。今では草一本ない場所で、尾だけが風に揺れる。",
  en_desert_cactus:"白い花が一晩だけ咲く夜には、よく足を止めた。今の小さな白い花にも、同じ香りが残っている。",
  en_desert_beetleroller:"代々運ばれる土の玉が、水路の穴を塞いでくれた。水のなくなった溝にも、丸い土がいくつも並ぶ。",
  en_desert_mirageimp:"旅人の望む景色に化ける一族。いなくなった友を探す願いが増え、化ける姿も次第に人の形ばかりになった。",
  en_desert_thornlizard:"熱い砂から子を隠すため、とげを茂らせたトカゲ。子の巣が嵐に消えてもそのとげは抜けなかった。",
  en_desert_oasisfrog:"泉のほとりで、代々同じ節が歌われてきた。水が細くなった今も、草陰からあの歌が聞こえる。",
  en_desert_sandshark:"砂の下に海があったという。潮の香りのする砂粒へ、今の砂ザメたちも鼻先を向ける。",
  en_desert_brickgolem:"昔、れんがを運ぶ者たちに家を造ってもらった。崩れた家の前には今も、寸分違わぬ壁がいくつも積まれている。",
  en_desert_mummy:"王を守ると誓う兵の包帯には、王の名が織られる。その王の名は、今の玉座には刻まれていない。",
  en_desert_worm:"大地の底に眠る水を求めて掘り続けたもの。乾いた川床を飲み込むたび、知らぬ海の味がするという。",
  en_desert_cursedpriest:"昔、葬列の傍らでこの神官の先達に代々伝わる祈りを聞いた。最後の一節が途絶えた今、残りの言葉では何も眠らない。",
  en_desert_tombscarab:"王の遺体を土へ返す虫を、神官は棺の守りに使った。王が骨となった墓にも、その子孫は棲み続けている。",
  en_desert_ashjackal:"都が消える日の夕方、門番は最後の番犬に骨を与えた。残ったものは骨ばかりであった。",
  en_desert_hourglassman:"失った家族ともう一度会うため、時を砂に閉じ込めた男。砂が落ちきるたび、再会の日が一日遠ざかる。",
  en_desert_wrapwitch:"旅の間、包帯の魔女の一派には何度か世話になった。救えぬ者が増え、自らを包むことで嘆きに耐えたという。",
  en_desert_sunkenking:"王が自らの影を臣下に守らせたという話は、以前から聞いていた。臣下が砂に還った今、影だけが玉座にいる。",
  en_desert_saltstatue:"海辺に立てられた像は、砂漠になってなお潮を待つ。あらゆる涙を吸い込んだ塩が、その身体を成している。",
  en_desert_gravedigger:"雨を呼ぶため、墓穴を深く掘るという教えがあった。埋め戻された墓穴を、まだ一つも見つけていない。",
  en_glacier_shot:"若い魔法使いは雪の結晶を集めて杖に嵌める。同じ形の結晶を見つけた時にだけ、杖を捨ててよいという。",
  en_glacier_rush:"頭巾のつららを整える習わしがある。昔の集落が厚い氷に覆われても、その身支度を変える者はいない。",
  en_glacier_frostscribe:"霜の見習いたちと窓の文字で話をした。今の子が書いた返事も、朝日が昇るまでの短い命だった。",
  en_glacier_snowtosser:"雪玉の大きさで仲間の腕前を量る。小さな雪玉ほど形がよいが、これを競う者はいない。",
  en_glacier_pengmage:"代々、空を飛ぶ稽古だけは欠かさない。雪原に残る滑り跡は何本もあるが、羽ばたいた跡は見つからない。",
  en_glacier_flakewisp:"雪の形を比べて眠る場所を選ぶ。その跡にだけ残る小さな六角形を見つけて、少し懐かしく思う。",
  en_glacier_wolf:"月を見て遠吠えすれば、昔は谷の向こうで別の群れが答えた。今は雪に音を吸われ、返事のない谷が増えた。",
  en_glacier_fairy:"この妖精は冬の匂いを知らせるため村へ降りる。凍りついた村では、窓の外から誰かを待つ姿を見かける。",
  en_glacier_iceseal:"息継ぎの穴ではよくアザラシたちが順番を待っていた。今は厚くなった氷の下から、遠い声ばかりが響く。",
  en_glacier_aurorafish:"夜空を泳ぐ魚は、地上の水面に映る光を食べる。凍った湖の上で、少しずつ痩せていく。",
  en_glacier_snowmole:"夏の木の実を巣に隠す。最近の長い冬では、まだ木の実の残る巣穴を見つける方が難しい。",
  en_glacier_icebuilder:"雪原で旅人のために宿を建てる一族。客が来なくなっても風のない夜には窓と扉が造り足される。",
  en_glacier_frostowl:"吹雪の道しるべとなる鳥。雪に埋もれた旅人の持ち物を拾う習性があり、巣には古い荷がいくつも残る。",
  en_glacier_hotspring:"以前、泉のそばで歌を聞いた。泉が凍った後も、この種の宿る湯気にはなぜか同じ旋律が残っている。",
  en_glacier_yeti:"昔の雪男は、谷に降りてくると置いてある食べ物を静かに持ち帰った。今は誰も訪れず、置き場だけが残った。",
  en_glacier_golem:"巨大な雪崩から村を守るため、氷に心を吹き込んだ護り手。村が氷の下に沈んだ今、何を守るべきか知らない。",
  en_glacier_frozenbride:"花嫁の指には指輪の跡がある。凍った指の周りには、いつまでも新しい白い糸が巻かれている。",
  en_glacier_icelancer:"戦列を離れてはならぬと命じられた兵は、吹雪の中で槍を握ったまま眠った。命令は彼の墓にも届かない。",
  en_glacier_mournbell:"鐘楼の住人と一日の終わりを分け合った。今の鐘つきが引く縄には、古い手の跡が幾重にも残っている。",
  en_glacier_paleyeti:"雪男に似た影。吹雪の中に置き去りにされた人が、助けを呼ぶうちにその輪郭を真似るようになったという。",
  en_glacier_shiverghost:"温かな炉の前で眠りたいと願った魂。暖炉の煙が消えた後も、雪の内側で小さく震えている。",
  en_glacier_icecoffin:"雪に埋もれた町では棺を掘り出す者もいなかった。冷たさを覚えた棺は、中の亡骸を抱いて歩く。",
  en_glacier_avalanche:"埋まった者が呼び合う声が、山肌を移動するうち大きな雪となった。行き着いた谷にも、彼らの家はない。",
  en_glacier_frostbomb:"雪崩を起こして山道を開くための火薬が、融けぬ氷に閉じ込められた。火を入れた者の名を刻む札だけが残る。",
  en_volcano_shot:"杖の火で焼く菓子には、わずかに灰を混ぜる。昔食べた焼き菓子と同じ、ほろ苦い香りがする。",
  en_volcano_rush:"父から受け継いだ黒曜石の槍の研ぎ方には、刃の艶も含まれる。鏡のような刃ほど、戦場では目立つ。",
  en_volcano_emberscribe:"火の粉で文字を描く技は、この土地に古くから伝わる。炉の跡に、若い書き手が残した同じ筆跡を見つけた。",
  en_volcano_magmatoss:"丸めた溶岩を器用に投げる。昔から炉の周りではこの遊びが盛んだったが、今は投げ返す相手が少ない。",
  en_volcano_coalkid:"冷たい岩に座るとくしゃみで火を吹く。暖を取るにはよいと思われるが、出るのはたいてい灰である。",
  en_volcano_flamewisp:"炉の炎を真似る習性を、昔から見かけていた。炉の消えた今も、火花を繰り返す群れがいる。",
  en_volcano_salamander:"皮の光り方で互いを見分ける火トカゲ。灰の多くなった山では、群れの目印も次第に薄れている。",
  en_volcano_slime:"かじ屋が余った溶岩を捨てた穴に生まれた。冷えた仲間の破片を取り込み、ひとりだけ熱を保つ。",
  en_volcano_lavaeel:"地下の熱い川をのぼるうなぎの一種。岩脈が固まってしまい、かつての産卵場へ戻れない。",
  en_volcano_ashmole:"灰の中にぬくもりを求めて巣を掘る。仔がいなくなった巣でも、寝床の穴だけは決して埋めない。",
  en_volcano_forgeimp:"かじ屋の鎚の音を、助手の小鬼はよくまねていた。炉が止まった今も、その音だけは聞こえる。",
  en_volcano_fireant:"隊列を作る合図を火山の震動がかき消す。迷った兵隊は、巣のあった方角へ石を運び続ける。",
  en_volcano_smokebird:"炉の煙から生まれる鳥。煙突が崩れた後も、煙の最後の形を自分の羽根に写し取った。",
  en_volcano_pumicehealer:"傷に当てる軽石の粉は、癒した者の体温を留める。亡骸の傍らでは、石のように冷たかった。",
  en_volcano_imp:"炉の火を消すなと命じられた小鬼たち。火山の噴煙に住処を奪われても、消えた炉を温め続ける。",
  en_volcano_hound:"熱い灰の夜、番犬は家族の帰りを待っていた。家の匂いが消えるほど、毛並みに宿る火だけが大きくなった。",
  en_volcano_burnedmonk:"修道院が健在だった頃、僧たちと代々伝わる山の祈りを唱えた。焼けた僧の言葉は、私たちが知っていたものとは異なっていた。",
  en_volcano_chainedbeast:"噴火のたびに生贄として繋がれた獣。とうに鎖は切れているのに、見えぬ杭の周りを歩く。",
  en_volcano_cinderqueen:"灰の国では故人の火種を小さな炉に移す。炉の数だけが増え、女王の冠にはまだ余地がある。",
  en_volcano_obsidianknight:"火に呑まれる民を守るため鎧に溶岩を流し込んだ騎士。固まった鎧の内には、最後の命令だけが残っている。",
  en_volcano_magmaheart:"山のふもとの温かな生活を支えた熱源が、やがてすべてを焼いた。鼓動のような響きは、消えた町にも届く。",
  en_volcano_ashpriest:"火葬のあと、灰の司祭の一族と故人の話をするのが常だった。祭壇に残った古い骨壺には、誰の名も記されていない。",
  en_volcano_brimstone:"地底で息をする鉱物から漏れる黄色い煙。かつてそこに満ちていた声を、煙の形だけが真似ている。",
  en_volcano_hellwatcher:"災いが来るとき鐘を鳴らす目を、人々は山頂に置いた。目が見た最後のものは、すでに鐘のない村だった。",
  en_space_shot:"星の小さな模型を並べる技には古い系譜がある。今の魔法使いが並べた軌道には、既に消えた星のものも混ざる。",
  en_space_rush:"星くずを集めて頭巾にしまう。どんな星の欠片であるか、持ち主にも見分けのつかぬことが多い。",
  en_space_starscribe:"若い書き手は古い星図を写して星の名を覚える。空にない星の名まで、覚えなければならないらしい。",
  en_space_cometcaller:"ほうき星を呼ぶのは、古くから伝わる遊びである。近頃は呼んでも戻らぬ星が増え、待つ時間が長くなった。",
  en_space_moonhopper:"丸くなって眠る姿は小さな月に似る。なるべく同じ場所で眠るものだが、近頃は落ち着ける場所も少ない。",
  en_space_satellite:"近くのものを周回することで、落ち着きを得る。軌道を離れるのは珍しく、離れたものにも小さな衛星が宿る。",
  en_space_jelly:"星が生まれる海を漂うクラゲ。光の流れを辿る性質のためか、もう星のない空域へ向かう群れがある。",
  en_space_golem:"途上で砕けた惑星の破片が集まったもの。身体の石が欠けるたび、かつての星の軌道を少し思い出す。",
  en_space_ufo:"小さな円盤が故郷の通信を拾っていた。声が途絶えてからは、同じ信号を明け方まで発信する。",
  en_space_nebulaslug:"星雲の粒を食べて成長するなめくじ。その身体には、もう生まれることのない星の色が混ざっている。",
  en_space_warpimp:"行きたい星へ飛ぶたびに、元の場所を少し忘れる。帰り先の印を失い、今では飛ぶことだけが得意になった。",
  en_space_asteroid:"かつて一つの惑星の一部であった小石。長い歳月の間に他の破片は遠く離れ、ひとりの軌道を回る。",
  en_space_robotmedic:"この型の機械はどの患者にも同じ順に薬を並べる。古い診療室では、誰も来ぬ朝にも薬包だけが増えている。",
  en_space_gravitycube:"重力のない部屋に上下を与えるために置かれた箱。住む者が去った今も、空の部屋が崩れないよう力を働かせる。",
  en_space_alien:"帰りの便を失った観測者は、仲間の声が届かぬまま歳を重ねた。最後の記録には、知らぬ星の景色が描かれている。",
  en_space_beast:"人々が昔、星を結んで想像した獣。その形を教える歌が忘れられ、獣の背で星が一つずつ消える。",
  en_space_voidpriest:"かつて虚空に住む司祭たちと、何もないとは何かを語った。今、彼らの祭壇には空白を恐れる祈りばかりが刻まれる。",
  en_space_eyecluster:"絶えた種族が空に刻んだ星図の化石。眼に似た輝きは、もはや何かを見ているのではなく待っている。",
  en_space_blackstar:"燃え尽きようとする星に、願いを託した者たちがいた。願いを宿したまま光を失い、暗い心臓だけが残った。",
  en_space_starshepherd:"星々が迷わぬように導く羊飼い。その星が次々と落ちても、帰って来るはずの数を減らそうとしない。",
  en_space_silentastronaut:"帰還信号の記録は、いくつもの日付を越えて同じ時刻で途切れる。飛行士の手袋には、星の名が縫い込まれている。",
  en_space_orbitking:"無数の星を従わせる力は、最後の星の軌道すら自由にできなかった。空の玉座の周りを自ら巡る王。",
  en_space_darkcomet:"望みを届けるはずだった星が、観測されぬまま通り過ぎた。長い尾にまとった願いは、どれも行き先がない。",
  en_space_quasar:"ひとつの星が滅びた中心でなお鼓動する光。遠い場所へ届く頃には、それを待つ者も滅びている。",
  en_mirror_shot:"欠片を替えるごとに、帽子の下の顔も変わる。同じ欠片だけは、何度嵌め直しても元の顔を映さない。",
  en_mirror_rush:"二つの足音が一つの鏡から響く。鏡を背に歩くと、遅れていた足音の方が先に近づいてくる。",
  en_mirror_glassscribe:"工房の手本に受け継がれた筆順をなぞった。鏡に映せば文字は読めるが、墨の乾く順序まで逆になっていた。",
  en_mirror_prismcaller:"虹の片端は石壁に、もう片端は見知らぬ庭に架かる。光を集めるたび、庭の色が一つずつ失われる。",
  en_mirror_reflectkid:"人の仕草をよく真似る。左手を挙げると右手を挙げるが、握った指の数までは必ずしも同じでない。",
  en_mirror_shardwisp:"集めた光で辺りが明るくなるとは限らない。欠片の中にだけ、昼間の路地が映ることがある。",
  en_mirror_fairy:"割れた鏡の周囲にだけ集まる妖精がいる。ひとつの面をのぞくたび、残る鏡に同じ顔が増える。",
  en_mirror_hand:"手鏡には旅装の後ろ姿が映る。鏡の向きが変わっても、旅人の方は一度も振り向かない。",
  en_mirror_twinmask:"片方の面を隠すと、もう片方が泣き始める。涙が落ちるのは、隠された方の頬である。",
  en_mirror_kaleido:"群れが羽を広げると七色の模様になる。羽の数を数えると、使われている色が一つ多い。",
  en_mirror_glasssmith:"昔、こちらの街の工房で曇った鏡を磨き直してもらった。鏡の向こうの職人は、鏡に映った指で手の皺まで磨いている。布の印も裏返っていた。",
  en_mirror_mirrorlancer:"磨かれた床に槍の稽古の跡がある。槍を持たぬ像の足元にも、同じ突き傷が残っていた。",
  en_mirror_lenseye:"閉じられた瞳に遠い景色が残る。まばたきのたび、同じ町の家並みが一軒だけ変わる。",
  en_mirror_polisher:"白い布で同じ鏡を磨き続ける。鏡面の曇りは晴れず、布の方に見知らぬ顔が浮かぶ。",
  en_mirror_shadow:"影だけが壁の向こうまで続いている。影が地面を離れた場所には、まだ足跡が残る。",
  en_mirror_clown:"劇場には、一人分の席だけが折れている。道化の面はどれも、そこを向いた時にだけ笑う。",
  en_mirror_brokenbride:"花嫁の手鏡の一面だけが裏返っている。鏡の隙間に挟まった白い布は、どの面にも映らない。",
  en_mirror_faceless:"鏡板には、ひとつ分の顔の跡が残っている。その前に立つ者の顔は、鏡板の裏側を見つめている。",
  en_mirror_echoqueen:"どの鏡の女王も、別の口の動きで同じ声を発する。玉座の背には、同じ冠の擦り跡が三つある。",
  en_mirror_crackedking:"王座の背の紋章は、違う国のものが互いに重なっている。どちらの紋章にも、ひびの先に王の顔がない。",
  en_mirror_shadowtwin:"双子の足跡は、鏡の内と外で数が違う。砕けた面の下には、片方の帰り道だけが残されている。",
  en_mirror_glassbomb:"砕けた鏡の破片を並べると、一枚分より多くの面ができる。どの破片にも同じ暗い部屋が映る。",
  en_mirror_lightthief:"灯から光を拾う影。その影が去った後には、炎の形だけが壁に残っていた。",
  en_mirror_prismgod:"偶像の台座には、互いに異なる向きで祈りの言葉が刻まれている。どの言葉にも、最後の一字がない。",
  en_overworld_shot:"晶膜の内と外が入れ替わる姿を、幾度も観察した。近頃、もとの向きに戻らぬ膜が目立つ。",
  en_overworld_rush:"境界線が分かれると、別の境界がその間に生える。以前とは異なる位置で途切れることが増えた。",
  en_overworld_bloom:"以前から骨と花は互いの形を借りていた。今はどちらが先に形を替えたか、見分けることが難しい。",
  en_overworld_echo:"声の反響に胴が生える習性は昔から見られた。いまは発声の前に胴が現れることさえある。",
  en_overworld_shell:"殻の傾きで潮の向きが変わる。かつて見たのとは逆さの潮が、最近は殻の外にも流れ出す。",
  en_overworld_glassmoss:"光を真似る苔は、明るいところほど育つ。近頃は光が去ったあとも、その向きを保つようだ。",
  en_overworld_forestdevil:"森の悪魔に似た輪郭を、菌糸と鉱物が繰り返し描いている。元の輪郭に戻ることは、今のところない。",
  en_overworld_owlking:"羽根と鱗に増えた眼の動きは、互いに揃わない。かつて王が見ていた景色を知る眼があるか、私には分からない。",
  en_overworld_batcount:"飛んだ膜が鉱脈に移り、鉱脈がまた膜となる。その循環は、飛び帰ることだけを忘れていた。",
  en_overworld_blinddragon:"洞窟は透けた骨を持ち、骨から洞窟の形が取り除かれていく。竜の奥に残った暗さは、どこにも出入りできない。",
  en_overworld_pharaoh:"黄金の冠は標本を選び、選ばれたものは次の冠になる。かつて冠の下にあった形は、その循環から除かれた。",
  en_overworld_mummyguard:"根が包帯をほどくたび、石棺も身体の内側に増える。包んでいた者の痕跡だけが、どの根にも含まれない。",
  en_overworld_yetielder:"熱が氷毛の内側で増え、冷たさはかつての輪郭を離れる。長老であったという境界が、両者の狭間で薄れていく。",
  en_overworld_icedragon:"晶鱗の共鳴は共に凍るものを取り替え続ける。以前見た竜の形に似ているが、同じ竜かどうかは判別できない。",
  en_overworld_hornedking:"燃えない溶岩から珊瑚が伸び、珊瑚から骨が生まれる。角の形を持つものだけが、燃えていた記憶に近い。",
  en_overworld_impchief:"ひとつだった小鬼に群体が宿ったのではなく、群体のどこかが小鬼と呼ばれていた。名を呼ぶと別の境界が開く。",
  en_overworld_blackhole:"曲げられた事象の先に、私は同じ入口を見つけられなかった。使者と呼ばれた痕跡も、その向こう側にあるらしい。",
  en_overworld_aliencaptain:"船室と器官は互いの内側をなす。操縦していたという事象を探しても、そこから先の輪郭が見つからない。",
  en_overworld_entropy:"崩れ方ばかりが残り、何の形だったかは観察できない。この法則自身も崩れ続けているようだ。",
  en_overworld_chronoskin:"抜け殻が現れたあとで、元の事象が生まれることがある。以前の抜け殻が何を失ったのか、まだ記録に書けない。",
  en_overworld_causality:"結果が先に糸を織り、原因は後から結び目になる。ほどけば、結ばれる前の形まで消滅する。",
  en_overworld_oubliette:"忘れられたものではなく、忘れられたという事実を食らう穴。穴の周縁には、その欠落に気づくものさえ残されていない。",
  en_overworld_ouroboros:"尾を喰らう輪が分岐し、互いの始まりを飲み込む。終わりのないことだけが残り、何が続いていたかは失われた。",
  en_overworld_atlas:"支える力が輪郭ごと内側に折れ、その重さを支える別の重さになる。支えられていた事象はとうに別の向きへ落ちた。",
  en_overworld_narcissus:"像と影が互いの輪郭を欲しがり、向きを入れ替え続けた。どちらをもたらした存在があったかを確かめる面はない。",
  en_overworld_chimera:"複数の断片が移り変わりながら一つの姿をつくる。見覚えのある形もあるが、ひとつの来歴に結びつけることはできない。",
  ex_thief:"昔から金貨が一枚足りないという噂を聞いた。最初に返さなかった借りを、今も数えているのかもしれない。",
  ex_glut:"飲み込んだものを次々に吐き出しては、また違うものを口にする。満腹になったところを、まだ見たことがない。",
  el_rare_maskbook:"昔から、その本の頁を読んで姿を消した者がいると聞いた。仮面の奥を見たという話だけは、誰からも聞けなかった。",
  el_rare_eyemage:"かつて遠い土地で、同時に四つの視線を避ける者はいないと噂になった。私は近くで観察できる機会を望んではいない。",
  sp_wanderer:"遠い昔から、「手の多い放浪者」には道を譲れと言われた。何を求めて歩くのか、知っている者の記録は残っていない。",
  el_l3_exile:"海に囲まれた古い牢獄に、首を持たず幾度も身体を替える囚人がいたと聞く。あの火に似た頭を見ても、噂を確かめに行く気にはなれない。",
  el_l3_towerknight:"古い酒場では、赤い布をまとった剣士が同じ塔を何度も登るという噂が絶えなかった。塔の途中に落ちていたものは、いつも人のものではなかったらしい。",
  el_l3_nighthunter:"夜が終わらぬ土地の狩人について、鞭と十字の印だけが古い記録に残る。最後の夜には、狩られる側さえ空から消えたという。",
  el_l3_storykeeper:"昔から森の小屋で、獣の絵を札に閉じ込めて天秤を量る老人の話を聞いた。物語を終わらせるには、札を捨てるだけでは足りないらしい。",
  el_hammer:"まだ街道が賑わっていた頃、巨大な鉄槌を引きずる戦士の噂を聞いた。槌を止めようとした門だけが、その後に残ったという。",
  boss_forest_0:"何度も根元に腰を下ろし、話を聞かせてもらった。芽吹く木の名をすべて覚えていた彼は、今も古い森を探している。",
  boss_forest_2_1:"代々の花の女王から、開花の時刻を教わった。春の饗宴には花粉をまとう客も多かったが、今は招待状の蔓だけが伸びる。",
  boss_forest_3_0:"古い悪魔の言葉を理解する者は少ない。かつて森の境界で挨拶を交わしたが、彼の眠る奥には入らなかった。",
  boss_forest_3_1:"王の蔵書を何度も借りた。空になった森でも本を閉じないのは、返すべき本の場所を知っているからだろうか。",
  boss_cave_0:"昔、水晶の声を聞く術を彼から学んだ。今の結晶が鳴らす音には、私の覚えた言葉が一つも含まれない。",
  boss_cave_1_1:"市が開くたび、宝石商の先代に旅の話をねだられた。今の店先に並ぶ石にも、あの店の刻印が残る。",
  boss_cave_1:"伯爵とは月のない晩に言葉を交わした。昔から夜道には詳しかったが、今は私の顔も暗闇の敵と見えるらしい。",
  boss_desert_1_1:"昔、旅の途中で蛇を操る一族に井戸の場所を聞いた。水脈が失われても、蛇が砂に描く古い地図は変わらない。",
  boss_desert_1:"かつて砂あらしの主に道を開いてもらった。穏やかな風で返した礼の言葉が、今は砂に掻き消される。",
  boss_desert_0:"王宮が砂に沈む前、ファラオとは日没の儀式で何度も会った。黄金の面に浮かぶ紋は、昔の祝福とは似ても似つかない。",
  boss_glacier_0:"春が来るたび、氷の女王に預けた種を受け取った。今は氷の奥に無数の種が眠り、誰も春を待たない。",
  boss_glacier_1_1:"かつて吹雪の夜に、その杖の灯を頼った。教わった風の読み方は今も覚えているが、彼の吹雪には静まる兆しがない。",
  boss_glacier_2_1:"雪の女王の宮殿では、氷の音を奏でる祝宴に招かれた。昔の曲を覚えているのか、今も誰もいない広間で舞う。",
  boss_volcano_0:"かつて角魔王に挨拶をしに赴いたが、話せたのは火の境界まで。あの頃から、怒りを買った岩でさえ形を留めなかった。",
  boss_space_0:"かつて土星の魔女と星図を広げ、互いの見知らぬ星を教え合った。今はその星図にない光ばかりを輪の内へ集めている。",
  boss_space_1:"ブラックホールの使者とは境界を隔てて短い問答をしただけだ。向こうから返る言葉は、その頃からひどく遅れて届いた。",
  boss_mirror_1_0:"こちらで暮らしていた頃の双子には、祝いの日に違う品を贈った。鏡の向こうでは、背を向けた片方の顔がもう一人の瞳に浮かぶ。",
  boss_mirror_1_1:"外の街を巡っていた一座の奇術を、祭りのたびに見に行った。鏡の劇場では、箱から出た手だけが硝子のように透けていた。空の客席から拍手が聞こえる。",
  el_l2_mask:"仮面の一座が町に来るたび、舞台を見に行った。二つの面の間で交わす古い言葉を、彼ら自身が聞き分けられなくなったらしい。",
  el_l3_chapel:"村々を巡る小聖堂で、私は幾度も雨宿りした。歩いていた司祭は見当たらず、今は建物のほうが旅を続けている。",
  el_glacier_fairy:"王宮で小さな妖精たちと雪解けを待った。今の小さな冠にも、あの頃と同じ花が飾られている。",
  el_mirror_fairy:"まだ森の工房にいた妖精たちと、窓ガラスの反射を追いかけたことがある。今、鏡の向こうの妖精の羽には別の空が映る。羽ばたくたびに雲の形が変わっていく。",
  el_l3_hourglass:"昔からこの術師の名は、時を借りたまま帰らぬ者の噂と共に語られた。私は一度もその手を取らなかった。",
  el_l3_raven:"黒羽の王冠の話を、遠い集落の炉端で聞いた。冠を見た者より、羽根を拾った者の数の方が多いという。",
  boss_forest_1_1:"枝の先の星は一年に一度だけ取り替える。古い星は森の子らに配られるが、雨に濡らすとすぐ土に戻る。",
  boss_forest_2_0:"花の精が落とす花弁は、落ちた場所に根を張る。道を塞ぐものまで花をつけるので、庭師はこの花を嫌う。",
  boss_forest_1:"王の傘の下では雨の音がしない。きのこの集落に招かれた折、代々の王がそこで食事を分けると教わった。",
  boss_cave_2_0:"貧しい鉱夫は、ゴーレムの足跡に小さな鉱脈を探した。足跡から鉱石を剥がすにも、一日がかりである。",
  boss_cave_2_1:"鉱夫は光を分ける母を、古い坑道歌の名で呼んだ。母が青白くなるほど、眠る幼体は明るくなる。",
  boss_cave_3_1:"竜の眠る洞では、水滴が落ちる場所を変えてはならぬという。百万の滴に混じる異音を、竜は聞き逃さない。",
  boss_desert_1_0:"昔、星読みの賢者たちに砂漠の星図を見せてもらった。星の消える場所だけが空欄になり、空欄にも名があった。",
  boss_desert_2_1:"大サソリの毒は、日光に晒すと深い紅色を帯びる。かつてこれを染料にした布は、代を越えて色褪せなかった。",
  boss_desert_3_1:"墓の番人は死者より長く眠る。かつて門を訪ねた折、眠りから呼び戻す言葉は棺の内側に記すものと聞いた。",
  boss_glacier_1:"大王の冠は氷河の子が毎年作り直す。昔、冠を持ってきた子に載せてやったことがある。あの頃はずいぶん大きかった。",
  boss_glacier_3_0:"雪男は最も古い足跡の上を歩く者を長老と呼ぶ。昔習った足跡の読み方で、谷を渡った。今は誰も辿らない道が多い。",
  boss_glacier_3_1:"竜の鱗の下では、冷たさすら動かない。最も古い鱗には、雪が降る以前の雨粒が残るという。",
  boss_volcano_1:"灰を集める魔法使いは、燃えたものの形を覚える。町を包んだ灰の中には、覚えきれぬほど多くの形がある。",
  boss_volcano_1_1:"代々の名工が受け継ぐ炉は決して冷めぬ。火の街で注文した壁の留め具も、まだ煤けた帳簿に載っている。",
  boss_volcano_2_0:"火の鳥の羽根は暗闇で光らず、日が昇ると燃え出す。鳥を待った者たちは、明けぬ夜にも灯を絶やさなかった。",
  boss_volcano_2_1:"大トカゲの背で冷えた溶岩は、何層もの薄い殻になる。古いものほど殻の内側に、かつての山肌を残す。",
  boss_volcano_3_1:"親分に渡る品には二つ分の取り分がいる。かつて渡した菓子は、その場で片方を仲間に分ける掟だった。皿だけが残った。",
  boss_space_1_1:"天文台の博士は望遠鏡の焦点を決して変えない。古い観測記録によれば、そこにあった星はとうの昔に消えた。",
  boss_space_2_0:"星くずのクジラが吐く息は、小さな流星群となる。海を渡り終えたものは、背に故郷の星図を持つという。",
  boss_space_2_1:"小さな隕石が王の周囲を巡り始めると、古い星舟の歌に新しい一節が加わった。冠には、帰る軌道を持たぬ石ばかりが嵌っている。",
  boss_space_3_1:"古い宇宙船の歴代船長は、日誌を母星の名で締めくくった。かつてその読み方を教わったが、もう星図にはない。",
  boss_mirror_2_0:"ガラスの蝶の鱗粉で磨かれた鏡には、羽の影だけが映る。蝶が羽ばたきを止めても、影は飛び続ける。",
  boss_mirror_2_1:"三面の鏡に、同じ場所が異なる姿で映る。一枚にだけ、まだ置かれていない椅子の脚が見えた。",
  boss_mirror_0:"白い宮殿の額には、どれも風景がない。黄衣の者が通る時だけ、同じ窓が額の奥にひとつずつ現れる。",
  boss_overworld_1_0:"同じ胎膜から根と皮膚と音が孵る。孵らなかったものは、産み落とされたという記憶だけを残す。",
  boss_overworld_1_1:"脱皮のたび、皮の外側に新しい空が現れる。古い空の下から、まだ皮を脱ぐ音が聞こえる。",
  boss_overworld_2_0:"冠は覇者の頭を選ばず、頭の記憶を選ぶ。これまで選ばれた者の名を、冠のどこにも記すことはできない。",
  boss_overworld_2_1:"ある形を押し退ける力だけが、形を得た。その前では、最も古い生き物すらまだ生まれたばかりである。",
  boss_overworld_3_0:"ここでは根も骨も時も、分ける者の到来を待っている。待っていたという記録は、到来より先へ続く。",
  boss_overworld_3_1:"あるものとないものの境を記そうとした。頁が空白になるより先に、書こうとした理由が消えていた。",
  el_forest_boar:"古い枝角には、木の種が落ちて芽吹く。森には、牙を避けて落ち葉を耕す小さな者がいたという。",
  el_forest_flower:"大輪花の蜜には、食べた獣の匂いが残る。香りのよい花ほど、虫が寄りつかない。",
  el_forest_imp:"森の小悪魔は、笑い声を頭目へ納める。昔、笑い声の質で通行料が決まり、通してもらうのに半日かかった。",
  el_forest_treant:"森の境を決める相談は、この大木の根元でなされた。議論が長引くと、枝の方から木の実が配られたものだ。",
  el_cave_bats:"坑夫は代々、夜の羽音に古い呼び名を重ねた。群れの声は長の翼から響き、耳を塞いでも消えぬという。",
  el_cave_slime:"大きな光スライムの体液は坑道の灯りに使われた。光を使い切ると、灯の中から小さな声がするという。",
  el_cave_mimic:"金ぴかの箱は、中身より金具の方が価値を持つ。鑑定に出された箱は、鑑定士ごと戻らなかった。",
  el_cave_lizard:"地底の隊長は代々、槍の石突に帰路を刻む。以前教わった坑道の印は、今の槍にもあった。どの道も塞がっている。",
  el_desert_scorpion:"赤い毒は砂でも容易に乾かない。古い旅籠には、赤く染まった床だけが残ることがある。",
  el_desert_cactus:"花が咲かない年には、棘の先に小さな実をつける。砂漠の子らは、これを花の骨と呼んだ。",
  el_desert_mummy:"隊長の包帯には兵の名が織られる。かつて軍の門を訪ねた折、名簿を別に持たぬと教わった。布は今も擦り切れていない。",
  el_desert_worm:"砂ワームが通った跡には、細かな砂ばかりが残る。かつて砂漠のガラス職人は、これを最上の砂とした。",
  el_glacier_wolf:"吹雪の夜、狼の長が吠えると谷に返事が響く。山の民は、その響きの絶えぬうちに道を帰った。歴代の長は白銀の毛の下に灰色を宿す。",
  el_glacier_yeti:"谷の貯蔵穴を預かる雪男は、木の実を雪に埋めて分けた。越冬の分け前を貰ったことがある。塩を少し欲しかった。",
  el_glacier_golem:"厚い氷壁は、かつて村人が書いた願いを閉じ込める。一番深い氷の中には、どうか冬が終わりますようにと刻まれた板がある。",
  el_volcano_salamander:"炎尾の火で焼いた土は、雨に打たれても割れない。古い火山の壺はみな、底だけが同じ黒色をしている。",
  el_volcano_slime:"熱を含んだスライムは、冷えた石を口から取り込む。吐き出すことのない石ほど、体の中で赤く光る。",
  el_volcano_imp:"団長が印を押すと、いたずらの被害者は次の仕掛け人になれた。火の街で見た古い掟では、団長だけがまだ順番を待っていた。",
  el_volcano_hound:"番犬の火を見て道を覚える旅人は多かった。住む者の消えた家の前でも、火は決して消えない。",
  el_space_jelly:"クラゲの体には、遠い星の色が透ける。観測のために小さな一片を採った者は、夜空から星を一つ見失ったという。",
  el_space_golem:"石を足すほど身軽になるというゴーレム。落ちた石は反対に、近くの星まで引き寄せてしまう。",
  el_space_alien:"古い観測所では、標本に故郷の座標を貼ると教わった。今の標本には、採取した場所と異なる座標ばかりが記されている。",
  el_space_beast:"十二の光は、旅人が一年の道を覚える目印であった。今は一つずつ、知らぬ星の位置へ移っていく。",
  el_mirror_hand:"鏡の背には幾重もの鎧が貼られている。欠けた金具は映らず、鏡の中にだけ無傷の鎧が重なっている。",
  el_mirror_shadow:"影には本来、持ち主にない傷はつかない。歩く影の胸の傷は、壁に映る姿では反対側にある。影が消えても、壁の傷は残った。",
  el_mirror_clown:"鏡の外にいた道化たちには、舞台の客に面を一枚選ばせる習わしがあった。鏡の舞台では剥がれた面の下にも同じ面がある。外の口が動かぬまま、笑い声が響く。",
  el_overworld_membrane:"表面が内側の形を選ぶ。奪われた内側は、表面を得たことのない生物として残る。",
  el_overworld_refraction:"角度によっては旅人の姿より先に、歩いた道が見える。道を辿る者が現れると、行く先の角度が変わる。",
  el_overworld_palimpsest:"文字を消さぬまま上に別の文字が重なる。記憶の主を一人に絞った瞬間に、その主を指す文字が変わる。",
  el_overworld_organism:"根のあいだに空腹が芽吹き、空腹の内側で新しい群れが生まれる。かつての捕食者を示す境目はない。",
  el_overworld_paradox:"同じ場所で共存できぬ法則が、互いの影を抱えている。矛盾を書き留めた記録も、その頁では同時に正しい。",
  el_overworld_fate:"糸には、まだ起きぬ傷の形が織り込まれている。傷を避けるほど、その部分だけ糸が太くなる。",
  el_knight:"騎士団では挨拶のたび盾を鳴らす。以前、門前で覚えた返礼を試したところ、随分と丁寧な音が返ってきた。",
  el_puppet:"人形の糸を結ぶのは、主の指紋を覚えさせるため。指のない人形には、糸を結ぶ中央の穴だけがある。",
  el_seer:"占星術師は人の運命を読むたび、一つの星に名を付ける。自らの星だけは空欄にしておくのが彼らの決まりである。",
  el_gear:"歯車の勘定には、回っていないものも含まれる。発明家の帳面では、完成した品より余分な歯車の数が多かった。",
  el_shade:"物陰に入り込むと、別の影が一つ増える。かげぼうしの借りた影を返す習わしは、どの土地にもない。",
  el_mirror:"鏡の令嬢が持つ手鏡には、旅の手土産として花を刻む。この鏡はどこを見ても同じ花だけを映している。",
  el_bomber:"爆弾の導火線は長いほど高い。見習いの帳簿で一番よく売れているのは、火のつかない導火線である。",
  el_rift_molt:"殻に赤い紋章が一つ埋まっている。周りの組織は、その形だけ避けるように伸びていた。",
  el_rift_tide:"揺れる体の奥に、小さな灯が浮かんでいる。灯が一つ消えるたび、坑道で聞いた声を思い出す。",
  el_rift_dune:"白い砂が降り積もる。足跡のいちばん深いところだけ、赤く濡れていた。",
  el_rift_frost:"花の形だけが、冠のように残っている。閉じかけた瞼の下を、一粒だけ水滴が伝っていた。",
  el_rift_cinder:"花弁の隙間に小さな羽が貼りついている。触れれば温かいと思ったが、指先に残ったのは霜だった。",
  el_rift_lens:"頭の膜の奥に二本の筋が見える。どちらも同じ方角を向いていない。",
  el_rift_stitch:"背の薄い膜には、細い筋が何本も走っている。壁に映る影には、一本だけ筋が足りない。",
  el_rift_choir:"最初の音には聞き覚えがあった。最後の音が鳴るたび、ほかの管から別の声が聞こえる。",
  el_rift_root:"枝先に、昔なら土の底にあった根が伸びている。根の先に残った土は、まだ湿っていた。",
  el_rift_vault:"箱の内側を覗いたが、底にたどり着かなかった。以前は金貨の数を数えられたはずだ。",
  el_rift_wrap:"ほどけた帯は床に触れない。端には、小さな印のような筋だけが残っている。",
  el_rift_wolf:"氷の向こうの足跡は、身体の進む方向と反対を向いている。霜の上に爪の跡だけが残った。",
  el_rift_tail:"尾の先には灰に似た淡い組織が広がっている。通った跡には、乾かない小さな光が点々と続く。",
  el_rift_furnace:"首のあたりに輪の形だけが残っている。大きく広がった喉の奥から、時々とぎれた鳴き声がする。",
  el_rift_orbit:"浮いた小さな器官は、それぞれ違う周期で巡る。中心に向かうものだけが一つもない。",
  el_rift_mass:"岩のような体に細い組織が何本も通っている。床の窪みだけは、以前と同じほど深かった。",
  el_rift_jester:"重なった面の口だけが合わない。どちらにも同じ笑いの形が、かすかに残っている。",
  el_rift_reverse:"膜の内側だった場所に、いまは外の光が当たる。境を確かめるように、輪郭だけが何度も震えた。",
  el_rift_knot:"引いた糸が先に結ばれ、結んだ指はまだ動いていない。ほどけた先に何があったか、見えなくなった。",
  el_l2_bell:"山道の番人には、帰る旅人の数だけ鐘を鳴らす務めがあった。山越えの晩に聞いた音は、今も最後の一打だけ続いている。",
  el_l2_lantern:"灯の向きが逆さになるのは、足元の影に火を分けるためである。かつて帰り道を照らす灯が、今は帰る者を待ち伏せる。",
  el_l2_spindle:"蜘蛛の糸は、切れた時より結んだ時によく響く。巣には、今も解かれぬ古い糸が残る。",
  el_l2_waxcrab:"封蝋の巨蟹の鋏には、古い紋章が埋まっている。開封されることのなかった手紙は、そのまま殻になったという。",
  el_l2_candlebird:"修道院では、燃え尽きた羽根を拾い祈りの灯にした。火を分けてもらうたび、翼の蝋がひと筋ずつ増えた。",
  el_l2_compass:"羅針盤の針は帰る場所を指すという。かつて旅人の持つ盤は、針が二本になった日から道を選べなくなった。",
  el_l2_jarserpent:"大蛇の二つの頭は、同じ壺に違う獲物を求める。割れた壺の中には、何度も吞まれた砂だけがある。",
  el_l3_door:"妖精の羽は、閉じた隙間を薄く裂いてできている。裂け目の向こうで笑うものが、こちらと同じ妖精かは分からない。",
  el_l3_hands:"灯眼は照らしたものの輪郭を覚える。今は回る眼の数だけ、別々の輪郭が同時に浮かんでいる。",
  el_l3_chainbeast:"鎖で繋がれた者を食らうのではなく、繋がれているという事実を喰らう。鎖の途切れた先に、元の主はいない。",
  el_l3_organ:"雲の管には、それぞれ異なる風の音が残る。かつて雨を呼ぶために吹かれた調べだが、その終わりだけが失われた。",
  el_l3_sphere:"深淵の液滴は器の形を覚えない。形を与えた者の影ばかり、表面の奥へ沈んでいく。",
};
if(courseFinalLayer('overworld')===4)medal('boss_overworld_4','外界 第4層の覇者','オーバーワールドの第4層ボスを撃破',[1,5,15],'course','card_overworld','hp',1);
// Append only: saved numbered perks must retain their historical indices.
medal('combo500','超越','500 HIT以上に到達した戦闘',[1,3,10],'combat','b_star','crit');
medal('combo1000','神域','1000 HIT以上に到達した戦闘',[1,3,10],'combat','evo_84','crit');
// Record milestones use the best value, never repeated additive awards. Damage received itself earns no reward.
for(const c of CHARS.filter(c=>c.id!=='ion'))medal('charrecord_'+(c.id||'hero'),c.name+'の武勇',c.name+'で敵を累計撃破',[30,150,500],'character',heroImg(c.id),'hp',1);
medal('charrecord_ion_young','幼少期のイオンの武勇','幼少期のイオンで敵を累計撃破',[30,150,500],'character',heroImg('ion','','normal'),'hp',1);
medal('record_streak','無傷の進撃','被ダメージなしの連続撃破記録',[10,50,150],'combat','ic_trophy','hp',1);
medal('record_hit','渾身の一撃','武器の一撃の実ダメージ記録',[100,1000,5000],'weapons','b_star','atk',.01);
medal('record_combo_dps','怒涛の連撃','コンボ中の最高平均DPS',[100,1000,5000],'combat','b_star','crit',.01);
const recordUnits={record_streak:'体',record_hit:'ダメージ',record_combo_dps:'DPS'};
for(const a of ACH)if(a.k.startsWith('charrecord_'))a.unit='体';else if(recordUnits[a.k])a.unit=recordUnits[a.k];

for(const b of specialFinalBosses('overworld'))if(b.diary)EN_FLAVOR[b.img]=b.diary;
// Stage catalog: discovery is awarded only by a real arena warning/spawn.
// Keep stable IDs; difficulty details can be updated without changing saves.
// A small subset of existing hostile shots carry an elemental clay core.
const ENEMY_ATTR={
  seed:{name:'蔓',img:'b_seed',mode:'move',duration:.38,power:.78,desc:'短い間、歩く速さが少し落ちる。回避の速さは変わらない。'},
  stone:{name:'鉱石',img:'b_quake',mode:'push',duration:0,power:.23,desc:'当たると弾の進行方向へわずかに押される。'},
  sand:{name:'砂風',img:'b_wind',mode:'move',duration:.42,power:.72,desc:'短い間、砂に足を取られて歩く速さが落ちる。回避の速さは変わらない。'},
  ice:{name:'氷',img:'b_ice',mode:'move',duration:.55,power:.68,desc:'短い間、冷えて歩く速さが落ちる。回避の速さは変わらない。'},
  heat:{name:'熱',img:'b_fire',mode:'reload',duration:.50,power:.55,desc:'短い間、時間で復帰する玉の再装填が少し遅くなる。戻ってきた玉はすぐ使える。'},
  water:{name:'水流',img:'b_water',mode:'push',duration:0,power:.20,desc:'当たると水流にわずかに押される。'},
  bubble:{name:'泡',img:'b_bubble',mode:'reload',duration:.36,power:.65,desc:'短い間、時間で復帰する玉の再装填が少し遅くなる。戻ってきた玉はすぐ使える。'},
  gravity:{name:'重力',img:'b_grav',mode:'pull',duration:0,power:.24,desc:'当たると弾が来た側へわずかに引かれる。'},
  echo:{name:'残響',img:'b_echo',mode:'reload',duration:.40,power:.60,desc:'短い間、時間で復帰する玉の再装填が少し遅くなる。戻ってきた玉はすぐ使える。'},
  mirror:{name:'鏡写し',img:'b_mirror',mode:'pull',duration:0,power:.20,desc:'当たると弾が来た側へわずかに引かれる。'},
  poison:{name:'毒',img:'b_poison',mode:'move',duration:.48,power:.76,desc:'短い間、足が重くなる。継続ダメージはなく、回避の速さは変わらない。'}
};
const ENEMY_ATTR_POOL={
 forest:['seed','poison'],cave:['stone','echo'],desert:['sand'],glacier:['ice'],
 volcano:['heat'],ruins:['water','bubble'],space:['gravity','ice','heat','sand','water','seed','stone'],
 mirror:['mirror','echo'],overworld:['gravity','poison','echo','stone','heat','ice','mirror']
};
const ENEMY_ATTR_RATE=[5,4,3]; // first through deepest levels; both difficulties
const enemyAttrDex=(co,k)=>'sg_attr_'+co+'_'+k;
const STAGE_GIMMICKS=[
 {id:'sg_desert_current',co:'desert',name:'流砂の流路',img:'sg_desert_current',where:'通常戦の床',desc:'砂の粒が流れる細い帯では、少しずつ足が運ばれる。',counter:'砂が流れる向きを見て、帯の横に出るか流れに逆らって歩く。回避中は流されない。',hard:'高難易度では流れが少し強く長くなる。'},
 {id:'sg_glacier_slide',co:'glacier',name:'薄氷の滑走面',img:'sg_glacier_slide',where:'通常戦の床',desc:'青白く光る薄氷の上では、歩き始めや止まるときに滑りやすくなる。',counter:'早めに進路を変え、帯の横へ出る。逆方向への入力と回避は普段どおり反応する。',hard:'高難易度では滑りが少し長くなる。'},
 {id:'sg_glacier_fissure',co:'glacier',name:'氷脈の割れ目',img:'sg_glacier_fissure',where:'第1〜2層・通常難易度',desc:'足元や進路に青白い氷が浮かび、少し遅れて氷が割れてダメージと冷えを与える。',counter:'氷が浮かんだ床から早めに離れる。重なっているときは横の空いた場所へ。'},
 {id:'sg_volcano_vent',co:'volcano',name:'地熱噴出口',img:'sg_volcano_vent',where:'第1〜2層',desc:'床に赤橙色の光とひびが現れ、その場所から溶岩が噴き出す。',counter:'床が光り始めたら外へ離れ、噴出が収まるまで戻らない。'},
 {id:'sg_ruins_current',co:'ruins',name:'潮の流れ',img:'sg_ruins_current',where:'各層の戦場',desc:'潮の流れる場所に入った玉の進路が緩やかに曲がる。',counter:'流れを見て、別の角度から玉を放つ。'},
 {id:'sg_ruins_pressure',co:'ruins',name:'水圧の噴出口',img:'sg_ruins_pressure',where:'第2〜3層',desc:'床に水圧の予告が現れ、遅れて激しい水流が噴き出す。',counter:'予告された床を離れ、噴出が終わってから戻る。'},
 {id:'sg_ruins_collapse',co:'ruins',name:'崩れる瓦礫',img:'sg_ruins_collapse',where:'第3層',desc:'ひびのある瓦礫が軋み、予告の後に崩れ落ちる。',counter:'予告の床を離れる。崩壊した壁の通り道を使う。'},
 {id:'sg_space_mix',co:'space',name:'混成する地形',img:'sg_space_mix',where:'各層の戦場',desc:'異なる世界の地形が互いに混ざり、重力異常に加えて過去の世界の現象が発生する。',counter:'床の光や粒子を見て、ひとつずつ現象を見極める。'},
 {id:'sg_space_pull',co:'space',name:'重力の吸引場',img:'sg_space_pull',where:'通常・高難易度',desc:'水色の光が中心に集まる重力異常。予告後に中心へ引かれる。',counter:'光が集まる床から離れるか、引力に逆らって歩く。回避中は引かれない。',hard:'高難易度では予告時の自分の位置が中心になり、内向きの吸引だけが発生する。'},
 {id:'sg_space_repel',co:'space',name:'反重力の斥力場',img:'sg_space_repel',where:'通常難易度',desc:'紫の光が外へ広がる重力異常。予告後に中心から押し出される。',counter:'紫の光が広がる床から離れるか、回避で押し出しを避ける。'},
 {id:'sg_mirror_reflect',co:'mirror',name:'鏡写しの床',img:'sg_mirror_reflect',where:'鏡の戦場',desc:'青い光の元の場所と、向かい側に赤く光る映り先が現れる。攻撃が起こるのは赤い側だけ。',counter:'青い光は安全。赤く光った床から発動前に離れる。'},
 {id:'sg_mirror_morph',co:'mirror',name:'変わる鏡の迷宮',img:'sg_mirror_morph',where:'一部のボス戦',desc:'壁が予告とともに消えたり、別の床に現れたりする。壁そのものはダメージを与えない。',counter:'光る消滅予告・生成予告を見て、新しい通り道と反射角を使い分ける。'},
 {id:'sg_ow_morph',co:'overworld',name:'変形する世界',img:'sg_ow_morph',where:'各層の戦場',desc:'壁や柱の配置が絶えず組み替わる。深い層ほど変化が頻繁になる。',counter:'緑や紫の壁予告を見て、先に開く床へ移動する。逃げ道を追いながら玉を反射させる。'},
 {id:'sg_ow_pulse',co:'overworld',name:'世界の脈動',img:'sg_ow_pulse',where:'第3〜4層',desc:'青白い光が地面を先に走り、1秒遅れて同じ場所から赤橙色の衝撃波が広がる。敵をブレイクしても止まらない。',counter:'青白い光は無害。赤橙色の波が届く瞬間に回避する。波が通り過ぎた床は安全。'},
 {id:'sg_ow_wake',co:'overworld',name:'因果の床',img:'sg_ow_wake',where:'第2層以降',desc:'現在地と進路の床に赤いひび割れが現れ、少し遅れて危険な床へ変わる。発動後もしばらく残る。',counter:'赤く光った床すべてから離れるように、横へ抜ける。'},
 {id:'sg_ow_shards',co:'overworld',name:'八方の因果破片',img:'sg_ow_shards',where:'第3〜4層・通常難易度',desc:'因果の床の中心から、光の粒が示す八方向へ破片が飛び出す。',counter:'赤い床から離れつつ、光の粒が並ぶ筋を避ける。破片はその筋に沿って飛ぶ。'},
 {id:'sg_ow_echo',co:'overworld',name:'因果の残響',img:'sg_ow_echo',where:'第3〜4層・通常難易度',desc:'因果の床が発動した後、別の地点に新しい赤いひび割れが現れる。',counter:'最初の床を避けても止まらず、次に光った床からも離れる。二つ目も予告の位置から動かない。'},
 {id:'sg_ow_apex',co:'overworld',name:'極限の裂け目',img:'sg_ow_apex',where:'高い試練値の深層',desc:'足元と進路に大きな裂け目の予告が現れ、短時間だけ激しく実体化する。',counter:'両方のひび割れから離れるように横へ抜ける。回避は裂け目が開く瞬間に合わせる。'},
 ...Object.entries(ENEMY_ATTR_POOL).flatMap(([co,ks])=>ks.map(k=>({
   id:enemyAttrDex(co,k),co,img:ENEMY_ATTR[k].img,name:ENEMY_ATTR[k].name+'の属性弾',
   where:'通常の敵弾の一部・深い層ほど増える',desc:ENEMY_ATTR[k].desc,
   counter:'敵弾の中に見える玉の形と色が目印。回避やバリアで防げる。追加効果は重ならず、一定時間続けて受けない。'
 })))
];
const API = {ENEMY_ATTR,ENEMY_ATTR_POOL,ENEMY_ATTR_RATE,enemyAttrDex,AFFINITY_RATES,CHAR_AFFINITIES,STAGE_GIMMICKS,EN_FLAVOR, CURSE_TUNING, OUTER_ALPHABET,OUTER_SOUNDS,outerRead,OUTER_ROOTS,OUTER_LEXICON,OUTER_GRAMMAR,OUTER_MARKS,OUTER_MARK_GROUPS,OUTER_NAMES,NEVRA_TRUE_NAMES,isMirrorNative,mirrorRead,nameScript,gameNameScript,assetUrl, ASSET_REVISIONS, CHAR_SPELLS, ION_GLYPHS, ION_YOUNG_GLYPHS, ION_EXISTENCE_MARK, charName, EGG_RULES,RANK_FORMS,FORM_RANK_ART,FORM_RANK_DESC,RIFT_TRIALS,RIFT_ELITES,RIFT_MOBS,RIFT_SWARM_RULES,riftElitePool,RIFT_ORIGIN_PAIRS,ABYSS_RULES,ABYSS_PAIRS,LEGACY_ABYSS_PAIRS,PRISM_EFFECTS,ASC_LEGACY,ASC_TARGETS,OMENS,BALL_UNLOCKS,UNLOCKABLE_BALLS,LEGACY_ACH,ACH_GROUPS,ASCENSION,JACKPOTS,LONG, RARE, MOVE, CHARS, CURSE_INV, initialBomb, bombImg, heroImg, FORM_ELS, TUNES, FAM, DEEP_ART, exImg, ROLES, ITEMS, POTIONS, PCOLS, ITEM_MAX, POT, BOMBS, OLD_ELS, NEW_ELS, GIM, SPECIAL, ELITE_C, BSP, EXTRA, BL, DEEP, LAYERS, NOTE,CURSES,HEXES,HARD,TITLE,SUB,VERSION,ELS,BALLS,EVOS,RAR,STATS,ARTS,COURSES,ELITES,ELITE_LAYERS,elitePool,BOSS_RARE,RARE_BOSS_RATE,NORMAL_FINAL_BOSSES,HARD_FINAL_BOSSES,OW_FINAL_ZONE,courseFinalLayer,fixedFinalBoss,specialFinalBosses,bossPool,pickBoss,BOSSES,NODES,ACH,EVENTS,pct};
if (typeof module !== 'undefined') module.exports = API; else root.D = API;
})(typeof window !== 'undefined' ? window : globalThis);
