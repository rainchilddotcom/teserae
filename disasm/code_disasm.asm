  00000: a00a                   lineA $a00a

getscreenbase: ; 0x00002
  00002: 3f3c 0002              move.w #$0002,-(sp)
  00006: 4e4e                   trap #14
  00008: 544f                   addq.w #2,sp
  0000a: 23c0 0000 89e4         move.l d0,($0089e4).l

setmode: ; 0x00010
  00010: 3f3c 0004              move.w #$0004,-(sp)
  00014: 4e4e                   trap #14
  00016: 544f                   addq.w #2,sp
  00018: 33c0 0000 89e8         move.w d0,($0089e8).l
  0001e: 3f3c 0000              move.w #$0000,-(sp)
  00022: 2f3c ffff ffff         move.l #$ffffffff,-(sp)
  00028: 2f3c ffff ffff         move.l #$ffffffff,-(sp)
  0002e: 3f3c 0005              move.w #$0005,-(sp)
  00032: 4e4e                   trap #14
  00034: dffc 0000 000c         adda.l #$0000000c,sp

supermode: ; 0x0003a
  0003a: 42a7                   clr.l -(sp)
  0003c: 3f3c 0020              move.w #$0020,-(sp)
  00040: 4e41                   trap #1
  00042: 5c4f                   addq.w #6,sp
  00044: 23c0 0000 3be4         move.l d0,($003be4).l
  0004a: 207c ffff 8240         movea.l #$ffff8240,a0
  00050: 4298                   clr.l (a0)+
  00052: 4298                   clr.l (a0)+
  00054: 4298                   clr.l (a0)+
  00056: 4298                   clr.l (a0)+
  00058: 4298                   clr.l (a0)+
  0005a: 4298                   clr.l (a0)+
  0005c: 4298                   clr.l (a0)+
  0005e: 4298                   clr.l (a0)+
  00060: 2039 0000 042e         move.l ($00042e).l,d0
  00066: 0480 0000 0064         subi.l #$64,d0
  0006c: 2e40                   movea.l d0,sp
  0006e: 0480 0000 0190         subi.l #$190,d0
  00074: 0480 0000 afc8         subi.l #$afc8,d0
  0007a: 0280 ffff ff00         andi.l #$ffffff00,d0
  00080: 23c0 0000 89e0         move.l d0,($0089e0).l
  00086: 0480 0000 afc8         subi.l #$afc8,d0
  0008c: 0280 ffff ff00         andi.l #$ffffff00,d0
  00092: 23c0 0000 89dc         move.l d0,($0089dc).l
  00098: 0680 0000 0018         addi.l #$18,d0
  0009e: 23c0 0000 3978         move.l d0,($003978).l
  000a4: 23c0 0000 397c         move.l d0,($00397c).l
  000aa: 6100 3208              bsr.w $032b4  ; swapscrn
  000ae: 41f9 0000 3bea         lea ($003bea).l,a0
  000b4: 6100 34ec              bsr.w $035a2  ; depack,decrunch
  000b8: 41f9 0000 b4d2         lea ($00b4d2).l,a0
  000be: 6100 34e2              bsr.w $035a2  ; depack,decrunch
  000c2: 41f9 0001 95fe         lea ($0195fe).l,a0
  000c8: 6100 34d8              bsr.w $035a2  ; depack,decrunch
  000cc: 6100 30b8              bsr.w $03186  ; preshift
  000d0: 2079 0000 89e0         movea.l ($0089e0).l,a0
  000d6: 2279 0000 89dc         movea.l ($0089dc).l,a1
  000dc: 3e3c 2647              move.w #$2647,d7
  000e0: 4299                   clr.l (a1)+
  000e2: 4298                   clr.l (a0)+
  000e4: 51cf fffa              dbf d7,$000e0
  000e8: 46fc 2700              move.w #$2700,sr
  000ec: 13fc 0002 ffff 820a    move.b #$02,($ffff820a).l  ; SYNCMODE
  000f4: 13f8 fa07 0000 3be0    move.b ($fffffa07).w,($003be0).l  ; MFP_IERA
  000fc: 13f8 fa09 0000 3bde    move.b ($fffffa09).w,($003bde).l  ; MFP_IERB
  00104: 13f8 fa17 0000 3be3    move.b ($fffffa17).w,($003be3).l  ; MFP_VR
  0010c: 08b8 0004 fa09         bclr #4,($fffffa09).w  ; MFP_IERB
  00112: 08b8 0005 fa09         bclr #5,($fffffa09).w  ; MFP_IERB
  00118: 08b8 0003 fa17         bclr #3,($fffffa17).w  ; MFP_VR
  0011e: 4238 fa1b              clr.b ($fffffa1b).w  ; MFP_TBCR
  00122: 08f8 0000 fa07         bset #0,($fffffa07).w  ; MFP_IERA
  00128: 08f8 0000 fa13         bset #0,($fffffa13).w  ; MFP_IMRA
  0012e: 23f8 0118 0000 3bd6    move.l ($0118).w,($003bd6).l  ; VEC_KBD
  00136: 21fc 0000 332c 0118    move.l #$0000332c,($0118).w  ; VEC_KBD
  0013e: 23f8 0070 0000 3bd2    move.l ($0070).w,($003bd2).l  ; VEC_VBL
  00146: 21fc 0000 332e 0070    move.l #$0000332e,($0070).w  ; VEC_VBL
  0014e: 7001                   moveq #1,d0
  00150: 6100 3a98              bsr.w $03bea  ; musix
  00154: 46fc 2300              move.w #$2300,sr

codego: ; 0x00158
  00158: 2079 0000 89e0         movea.l ($0089e0).l,a0
  0015e: 2279 0000 89dc         movea.l ($0089dc).l,a1
  00164: 3e3c 2647              move.w #$2647,d7
  00168: 4299                   clr.l (a1)+
  0016a: 4298                   clr.l (a0)+
  0016c: 51cf fffa              dbf d7,$00168
  00170: 33fc 0001 0000 89d6    move.w #$0001,($0089d6).l
  00178: 21fc 0000 332e 0070    move.l #$0000332e,($0070).w  ; VEC_VBL
  00180: 41f9 0001 6812         lea ($016812).l,a0
  00186: 2279 0000 89e0         movea.l ($0089e0).l,a1
  0018c: 93fc 0000 0022         suba.l #$00000022,a1
  00192: 6100 3644              bsr.w $037d8  ; decrun
  00196: 2079 0000 89e0         movea.l ($0089e0).l,a0
  0019c: d1fc 0000 7d00         adda.l #$00007d00,a0
  001a2: 2e3c 0000 0027         move.l #$00000027,d7
  001a8: 4298                   clr.l (a0)+
  001aa: 51cf fffc              dbf d7,$001a8
  001ae: 2079 0000 89e0         movea.l ($0089e0).l,a0
  001b4: 2279 0000 89dc         movea.l ($0089dc).l,a1
  001ba: 3e3c 2647              move.w #$2647,d7
  001be: 22d8                   move.l (a0)+,(a1)+
  001c0: 51cf fffc              dbf d7,$001be
  001c4: 4279 0000 89d6         clr.w ($0089d6).l
  001ca: 23fc 0000 b350 0000 8a30 move.l #$0000b350,($008a30).l
  001d4: 33fc 0000 0000 8a46    move.w #$0000,($008a46).l
  001dc: 33fc 00cd 0000 8a48    move.w #$00cd,($008a48).l
  001e4: 33fc 000a 0000 8a1c    move.w #$000a,($008a1c).l

scrgen: ; 0x001ec
  001ec: 2039 0000 3972         move.l ($003972).l,d0
  001f2: 41f9 0000 b47e         lea ($00b47e).l,a0
  001f8: 20fc 2020 2020         move.l #$20202020,(a0)+
  001fe: 117c 0020 0005         move.b #$20,5(a0)
  00204: 5288                   addq.l #1,a0
  00206: 243c 0000 0010         move.l #$00000010,d2
  0020c: b0bc 0000 000a         cmp.l #$0000000a,d0
  00212: 6d1a                   blt.s $0022e
  00214: 81fc 000a              divs.w #$000a,d0
  00218: 2200                   move.l d0,d1
  0021a: 0281 0000 ffff         andi.l #$ffff,d1
  00220: e4a8                   lsr.l d2,d0
  00222: 0680 0000 0030         addi.l #$30,d0
  00228: 1100                   move.b d0,-(a0)
  0022a: 2001                   move.l d1,d0
  0022c: 60de                   bra.s $0020c
  0022e: 0680 0000 0030         addi.l #$30,d0
  00234: 1100                   move.b d0,-(a0)

sync2: ; 0x00236
  00236: 0c39 0001 0000 3be8    cmpi.b #$1,($003be8).l
  0023e: 66f6                   bne.s $00236  ; sync2
  00240: 13fc 0000 0000 3be8    move.b #$00,($003be8).l
  00248: 6100 306a              bsr.w $032b4  ; swapscrn
  0024c: 4eb9 0000 19c8         jsr ($0019c8).l
  00252: 41f9 0000 899a         lea ($00899a).l,a0
  00258: 0c79 0000 0000 3992    cmpi.w #$0,($003992).l
  00260: 6612                   bne.s $00274
  00262: 4290                   clr.l (a0)
  00264: 42a8 0004              clr.l 4(a0)
  00268: 42a8 0008              clr.l 8(a0)
  0026c: 33fc 02ee 0000 3992    move.w #$02ee,($003992).l
  00274: 5379 0000 3992         subq.w #1,($003992).l
  0027a: 4280                   clr.l d0
  0027c: 3039 0000 3992         move.w ($003992).l,d0
  00282: b07c 0012              cmp.w #$0012,d0
  00286: 660e                   bne.s $00296
  00288: 4290                   clr.l (a0)
  0028a: 42a8 0004              clr.l 4(a0)
  0028e: 42a8 0008              clr.l 8(a0)
  00292: 30bc 0fff              move.w #$0fff,(a0)
  00296: b07c 000f              cmp.w #$000f,d0
  0029a: 6610                   bne.s $002ac
  0029c: 4290                   clr.l (a0)
  0029e: 42a8 0004              clr.l 4(a0)
  002a2: 42a8 0008              clr.l 8(a0)
  002a6: 317c 0fff 0002         move.w #$0fff,2(a0)
  002ac: b07c 000c              cmp.w #$000c,d0
  002b0: 6610                   bne.s $002c2
  002b2: 4290                   clr.l (a0)
  002b4: 42a8 0004              clr.l 4(a0)
  002b8: 42a8 0008              clr.l 8(a0)
  002bc: 317c 0fff 0004         move.w #$0fff,4(a0)
  002c2: b07c 0009              cmp.w #$0009,d0
  002c6: 6610                   bne.s $002d8
  002c8: 4290                   clr.l (a0)
  002ca: 42a8 0004              clr.l 4(a0)
  002ce: 42a8 0008              clr.l 8(a0)
  002d2: 317c 0fff 0006         move.w #$0fff,6(a0)
  002d8: b07c 0006              cmp.w #$0006,d0
  002dc: 6610                   bne.s $002ee
  002de: 4290                   clr.l (a0)
  002e0: 42a8 0004              clr.l 4(a0)
  002e4: 42a8 0008              clr.l 8(a0)
  002e8: 317c 0fff 0008         move.w #$0fff,8(a0)
  002ee: b07c 0003              cmp.w #$0003,d0
  002f2: 6610                   bne.s $00304
  002f4: 4290                   clr.l (a0)
  002f6: 42a8 0004              clr.l 4(a0)
  002fa: 42a8 0008              clr.l 8(a0)
  002fe: 317c 0fff 000a         move.w #$0fff,10(a0)
  00304: 4239 0000 3be8         clr.b ($003be8).l
  0030a: 0c38 0039 fc02         cmpi.b #$39,($fffffc02).w  ; ACIA_DATA
  00310: 6600 ff24              bne.w $00236  ; sync2
  00314: 33fc 0001 0000 89d6    move.w #$0001,($0089d6).l
  0031c: 21fc 0000 32d2 0070    move.l #$000032d2,($0070).w  ; VEC_VBL
  00324: 2079 0000 89e0         movea.l ($0089e0).l,a0
  0032a: 2279 0000 89dc         movea.l ($0089dc).l,a1
  00330: 3e3c 2647              move.w #$2647,d7
  00334: 4299                   clr.l (a1)+
  00336: 4298                   clr.l (a0)+
  00338: 51cf fffa              dbf d7,$00334

main: ; 0x0033c
  0033c: 23fc 0000 8a4a 0000 8a28 move.l #$00008a4a,($008a28).l
  00346: 23fc 0000 8d70 0000 8a2c move.l #$00008d70,($008a2c).l
  00350: 23fc 0000 9920 0000 8a10 move.l #$00009920,($008a10).l
  0035a: 23fc 0000 9226 0000 8a24 move.l #$00009226,($008a24).l
  00364: 41f9 0001 89cc         lea ($0189cc).l,a0
  0036a: 2279 0000 89e0         movea.l ($0089e0).l,a1
  00370: 93fc 0000 0022         suba.l #$00000022,a1
  00376: 6100 3460              bsr.w $037d8  ; decrun
  0037a: 2079 0000 89e0         movea.l ($0089e0).l,a0
  00380: d1fc 0000 7d00         adda.l #$00007d00,a0
  00386: 2e3c 0000 0027         move.l #$00000027,d7
  0038c: 4298                   clr.l (a0)+
  0038e: 51cf fffc              dbf d7,$0038c
  00392: 2079 0000 89e0         movea.l ($0089e0).l,a0
  00398: 2279 0000 89dc         movea.l ($0089dc).l,a1
  0039e: 3e3c 2647              move.w #$2647,d7
  003a2: 22d8                   move.l (a0)+,(a1)+
  003a4: 51cf fffc              dbf d7,$003a2
  003a8: 3f3c 0011              move.w #$0011,-(sp)
  003ac: 4e4e                   trap #14
  003ae: 548f                   addq.l #2,sp
  003b0: 0280 0000 0007         andi.l #$7,d0
  003b6: 43f9 0000 3abc         lea ($003abc).l,a1
  003bc: 2039 0000 3988         move.l ($003988).l,d0
  003c2: e988                   lsl.l #4,d0
  003c4: d3c0                   adda.l d0,a1
  003c6: 4280                   clr.l d0
  003c8: 4281                   clr.l d1
  003ca: 323c 1e78              move.w #$1e78,d1
  003ce: 2079 0000 89e0         movea.l ($0089e0).l,a0
  003d4: d1c1                   adda.l d1,a0
  003d6: 2f09                   move.l a1,-(sp)
  003d8: 6100 1424              bsr.w $017fe  ; qwikky
  003dc: 225f                   movea.l (sp)+,a1
  003de: 2079 0000 89dc         movea.l ($0089dc).l,a0
  003e4: d1c1                   adda.l d1,a0
  003e6: 6100 1416              bsr.w $017fe  ; qwikky
  003ea: 3f3c 0011              move.w #$0011,-(sp)
  003ee: 4e4e                   trap #14
  003f0: 548f                   addq.l #2,sp
  003f2: 0280 0000 0007         andi.l #$7,d0
  003f8: 41f9 0000 3abc         lea ($003abc).l,a0
  003fe: e988                   lsl.l #4,d0
  00400: d1c0                   adda.l d0,a0
  00402: 43f9 0000 3aac         lea ($003aac).l,a1
  00408: 22d8                   move.l (a0)+,(a1)+
  0040a: 22d8                   move.l (a0)+,(a1)+
  0040c: 22d8                   move.l (a0)+,(a1)+
  0040e: 22d8                   move.l (a0)+,(a1)+
  00410: 33fc 0001 0000 395a    move.w #$0001,($00395a).l
  00418: 6100 1118              bsr.w $01532  ; setlev
  0041c: 42b9 0000 3964         clr.l ($003964).l
  00422: 42b9 0000 395c         clr.l ($00395c).l
  00428: 6100 0fde              bsr.w $01408  ; disscore
  0042c: 4279 0000 3990         clr.w ($003990).l
  00432: 4279 0000 3982         clr.w ($003982).l
  00438: 33fc 0005 0000 3980    move.w #$0005,($003980).l
  00440: 41f9 0000 39b0         lea ($0039b0).l,a0
  00446: 2e3c 0000 0013         move.l #$00000013,d7
  0044c: 20fc 0100 0000         move.l #$01000000,(a0)+
  00452: 20fc 0000 0000         move.l #$00000000,(a0)+
  00458: 20fc 0000 0001         move.l #$00000001,(a0)+
  0045e: 51cf ffec              dbf d7,$0044c
  00462: 4279 0000 89d6         clr.w ($0089d6).l

sync1: ; 0x00468
  00468: 0c39 0001 0000 3be8    cmpi.b #$1,($003be8).l
  00470: 66f6                   bne.s $00468  ; sync1
  00472: 13fc 0000 0000 3be8    move.b #$00,($003be8).l
  0047a: 6100 2e38              bsr.w $032b4  ; swapscrn
  0047e: 0c79 0001 0000 3990    cmpi.w #$1,($003990).l
  00486: 660e                   bne.s $00496
  00488: 0c38 0039 fc02         cmpi.b #$39,($fffffc02).w  ; ACIA_DATA
  0048e: 6700 fcc8              beq.w $00158  ; codego
  00492: 6000 01a8              bra.w $0063c  ; slide
  00496: 0c79 0000 0000 3960    cmpi.w #$0,($003960).l
  0049e: 6700 0086              beq.w $00526
  004a2: 5379 0000 3960         subq.w #1,($003960).l
  004a8: 0c79 0008 0000 3960    cmpi.w #$8,($003960).l
  004b0: 6608                   bne.s $004ba
  004b2: 33fc 0666 0000 8968    move.w #$0666,($008968).l
  004ba: 0c79 0007 0000 3960    cmpi.w #$7,($003960).l
  004c2: 6608                   bne.s $004cc
  004c4: 33fc 0555 0000 8968    move.w #$0555,($008968).l
  004cc: 0c79 0006 0000 3960    cmpi.w #$6,($003960).l
  004d4: 6608                   bne.s $004de
  004d6: 33fc 0444 0000 8968    move.w #$0444,($008968).l
  004de: 0c79 0005 0000 3960    cmpi.w #$5,($003960).l
  004e6: 6608                   bne.s $004f0
  004e8: 33fc 0343 0000 8968    move.w #$0343,($008968).l
  004f0: 0c79 0004 0000 3960    cmpi.w #$4,($003960).l
  004f8: 6608                   bne.s $00502
  004fa: 33fc 0242 0000 8968    move.w #$0242,($008968).l
  00502: 0c79 0003 0000 3960    cmpi.w #$3,($003960).l
  0050a: 6608                   bne.s $00514
  0050c: 33fc 0141 0000 8968    move.w #$0141,($008968).l
  00514: 0c79 0002 0000 3960    cmpi.w #$2,($003960).l
  0051c: 6608                   bne.s $00526
  0051e: 33fc 0040 0000 8968    move.w #$0040,($008968).l
  00526: 0c79 0000 0000 8a44    cmpi.w #$0,($008a44).l
  0052e: 6708                   beq.s $00538
  00530: 5379 0000 8a44         subq.w #1,($008a44).l
  00536: 600a                   bra.s $00542
  00538: 0c38 0019 fc02         cmpi.b #$19,($fffffc02).w  ; ACIA_DATA
  0053e: 6700 01ba              beq.w $006fa  ; gopause
  00542: 0c79 0001 0000 8a42    cmpi.w #$1,($008a42).l
  0054a: 6700 00f0              beq.w $0063c  ; slide
  0054e: 5279 0000 8a1a         addq.w #1,($008a1a).l

lev: ; 0x00554
  00554: 0279 001f 0000 8a1a    andi.w #$1f,($008a1a).l
  0055c: 4a79 0000 8a1a         tst.w ($008a1a).l
  00562: 6600 004e              bne.w $005b2  ; nomove
  00566: 4279 0000 89da         clr.w ($0089da).l
  0056c: 41f9 0000 39b0         lea ($0039b0).l,a0
  00572: 3039 0000 3982         move.w ($003982).l,d0
  00578: 5240                   addq.w #1,d0
  0057a: c0fc 000c              mulu.w #$000c,d0
  0057e: d0c0                   adda.w d0,a0
  00580: d0f9 0000 3980         adda.w ($003980).l,a0
  00586: 43f9 0000 3aac         lea ($003aac).l,a1
  0058c: 7e03                   moveq #3,d7
  0058e: 7c03                   moveq #3,d6
  00590: 0c18 0001              cmpi.b #$1,(a0)+
  00594: 6608                   bne.s $0059e
  00596: 0c11 0001              cmpi.b #$1,(a1)
  0059a: 6700 02c8              beq.w $00864  ; fixobject
  0059e: 5289                   addq.l #1,a1
  005a0: 51ce ffee              dbf d6,$00590
  005a4: d0fc 0008              adda.w #$0008,a0
  005a8: 51cf ffe4              dbf d7,$0058e
  005ac: 5279 0000 3982         addq.w #1,($003982).l

nomove: ; 0x005b2
  005b2: 6100 1070              bsr.w $01624  ; disobj
  005b6: 1038 fc02              move.b ($fffffc02).w,d0  ; ACIA_DATA
  005ba: 0c79 0001 0000 89da    cmpi.w #$1,($0089da).l
  005c2: 671e                   beq.s $005e2
  005c4: b07c 0050              cmp.w #$0050,d0
  005c8: 6618                   bne.s $005e2
  005ca: 41fa ff8a              lea $00556(pc),a0
  005ce: 3210                   move.w (a0),d1
  005d0: 0441 0004              subi.w #$4,d1
  005d4: 33c1 0000 8a1a         move.w d1,($008a1a).l
  005da: 33fc 0001 0000 89da    move.w #$0001,($0089da).l
  005e2: b039 0000 89d8         cmp.b ($0089d8).l,d0
  005e8: 672a                   beq.s $00614  ; autorep
  005ea: 13c0 0000 89d8         move.b d0,($0089d8).l
  005f0: 33fc 000a 0000 8a1e    move.w #$000a,($008a1e).l
  005f8: b03c 004d              cmp.b #$4d,d0
  005fc: 6700 01ce              beq.w $007cc  ; goright
  00600: b03c 004b              cmp.b #$4b,d0
  00604: 6700 0212              beq.w $00818  ; goleft
  00608: b03c 0039              cmp.b #$39,d0
  0060c: 6700 011c              beq.w $0072a  ; gorotate
  00610: 6000 002a              bra.w $0063c  ; slide

autorep: ; 0x00614
  00614: 5379 0000 8a1e         subq.w #1,($008a1e).l
  0061a: 0c79 0000 0000 8a1e    cmpi.w #$0,($008a1e).l
  00622: 6618                   bne.s $0063c  ; slide
  00624: 33fc 000a 0000 8a1e    move.w #$000a,($008a1e).l
  0062c: b03c 004d              cmp.b #$4d,d0
  00630: 6700 019a              beq.w $007cc  ; goright
  00634: b03c 004b              cmp.b #$4b,d0
  00638: 6700 01de              beq.w $00818  ; goleft

slide: ; 0x0063c
  0063c: 6100 1bfa              bsr.w $02238  ; stars
  00640: 6100 2280              bsr.w $028c2  ; scroller
  00644: 6100 2bd4              bsr.w $0321a  ; bytebend
  00648: 4239 0000 3be8         clr.b ($003be8).l
  0064e: 0c38 0062 fc02         cmpi.b #$62,($fffffc02).w  ; ACIA_DATA
  00654: 6600 fe12              bne.w $00468  ; sync1

ending: ; 0x00658
  00658: 46fc 2700              move.w #$2700,sr
  0065c: 6100 2f36              bsr.w $03594  ; clrhbl
  00660: 11f9 0000 3be0 fa07    move.b ($003be0).l,($fffffa07).w
  00668: 11f9 0000 3bde fa09    move.b ($003bde).l,($fffffa09).w
  00670: 11f9 0000 3be1 fa13    move.b ($003be1).l,($fffffa13).w
  00678: 11f9 0000 3be3 fa17    move.b ($003be3).l,($fffffa17).w
  00680: 11f9 0000 3be2 fa1b    move.b ($003be2).l,($fffffa1b).w
  00688: 11f9 0000 3bdf fa21    move.b ($003bdf).l,($fffffa21).w
  00690: 21f9 0000 3bd6 0118    move.l ($003bd6).l,($0118).w
  00698: 21f9 0000 3bd2 0070    move.l ($003bd2).l,($0070).w
  006a0: 21fc 0808 0000 8800    move.l #$08080000,($ffff8800).w  ; YM_REG
  006a8: 21fc 0909 0000 8800    move.l #$09090000,($ffff8800).w  ; YM_REG
  006b0: 21fc 0a0a 0000 8800    move.l #$0a0a0000,($ffff8800).w  ; YM_REG
  006b8: 46fc 2300              move.w #$2300,sr

ending2: ; 0x006bc
  006bc: 2f39 0000 3be4         move.l ($003be4).l,-(sp)
  006c2: 3f3c 0020              move.w #$0020,-(sp)
  006c6: 4e41                   trap #1
  006c8: 5c4f                   addq.w #6,sp
  006ca: 3f39 0000 89e8         move.w ($0089e8).l,-(sp)
  006d0: 2f39 0000 89e4         move.l ($0089e4).l,-(sp)
  006d6: 2f39 0000 89e4         move.l ($0089e4).l,-(sp)
  006dc: 3f3c 0005              move.w #$0005,-(sp)
  006e0: 4e4e                   trap #14
  006e2: dffc 0000 000c         adda.l #$0000000c,sp
  006e8: 4879 0000 8926         pea ($008926).l
  006ee: 3f3c 0006              move.w #$0006,-(sp)
  006f2: 4e4e                   trap #14
  006f4: 5c4f                   addq.w #6,sp
  006f6: 4267                   clr.w -(sp)
  006f8: 4e41                   trap #1

gopause: ; 0x006fa
  006fa: 0c79 0001 0000 8a42    cmpi.w #$1,($008a42).l
  00702: 6714                   beq.s $00718
  00704: 33fc 0001 0000 8a42    move.w #$0001,($008a42).l
  0070c: 33fc 0032 0000 8a44    move.w #$0032,($008a44).l
  00714: 6000 ff26              bra.w $0063c  ; slide
  00718: 4279 0000 8a42         clr.w ($008a42).l
  0071e: 33fc 0032 0000 8a44    move.w #$0032,($008a44).l
  00726: 6000 ff14              bra.w $0063c  ; slide

gorotate: ; 0x0072a
  0072a: 41f9 0000 3aac         lea ($003aac).l,a0
  00730: 43f9 0000 3994         lea ($003994).l,a1
  00736: 1358 000c              move.b (a0)+,12(a1)
  0073a: 1358 0008              move.b (a0)+,8(a1)
  0073e: 1358 0004              move.b (a0)+,4(a1)
  00742: 1298                   move.b (a0)+,(a1)
  00744: 1358 000d              move.b (a0)+,13(a1)
  00748: 1358 0009              move.b (a0)+,9(a1)
  0074c: 1358 0005              move.b (a0)+,5(a1)
  00750: 1358 0001              move.b (a0)+,1(a1)
  00754: 1358 000e              move.b (a0)+,14(a1)
  00758: 1358 000a              move.b (a0)+,10(a1)
  0075c: 1358 0006              move.b (a0)+,6(a1)
  00760: 1358 0002              move.b (a0)+,2(a1)
  00764: 1358 000f              move.b (a0)+,15(a1)
  00768: 1358 000b              move.b (a0)+,11(a1)
  0076c: 1358 0007              move.b (a0)+,7(a1)
  00770: 1358 0003              move.b (a0)+,3(a1)
  00774: 41f9 0000 39b0         lea ($0039b0).l,a0
  0077a: 43f9 0000 3994         lea ($003994).l,a1
  00780: 4280                   clr.l d0
  00782: 3039 0000 3982         move.w ($003982).l,d0
  00788: c0fc 000c              mulu.w #$000c,d0
  0078c: d1c0                   adda.l d0,a0
  0078e: d0f9 0000 3980         adda.w ($003980).l,a0
  00794: 7e03                   moveq #3,d7
  00796: 7c03                   moveq #3,d6
  00798: 0c18 0001              cmpi.b #$1,(a0)+
  0079c: 6608                   bne.s $007a6
  0079e: 0c11 0001              cmpi.b #$1,(a1)
  007a2: 6700 fe98              beq.w $0063c  ; slide
  007a6: 5289                   addq.l #1,a1
  007a8: 51ce ffee              dbf d6,$00798
  007ac: d0fc 0008              adda.w #$0008,a0
  007b0: 51cf ffe4              dbf d7,$00796
  007b4: 41f9 0000 3994         lea ($003994).l,a0
  007ba: 43f9 0000 3aac         lea ($003aac).l,a1
  007c0: 22d8                   move.l (a0)+,(a1)+
  007c2: 22d8                   move.l (a0)+,(a1)+
  007c4: 22d8                   move.l (a0)+,(a1)+
  007c6: 22d8                   move.l (a0)+,(a1)+
  007c8: 6000 fe72              bra.w $0063c  ; slide

goright: ; 0x007cc
  007cc: 41f9 0000 39b0         lea ($0039b0).l,a0
  007d2: 43f9 0000 3aac         lea ($003aac).l,a1
  007d8: 4280                   clr.l d0
  007da: 3039 0000 3982         move.w ($003982).l,d0
  007e0: c0fc 000c              mulu.w #$000c,d0
  007e4: d1c0                   adda.l d0,a0
  007e6: d0f9 0000 3980         adda.w ($003980).l,a0
  007ec: 5248                   addq.w #1,a0
  007ee: 7e03                   moveq #3,d7
  007f0: 7c03                   moveq #3,d6
  007f2: 0c18 0001              cmpi.b #$1,(a0)+
  007f6: 6608                   bne.s $00800
  007f8: 0c11 0001              cmpi.b #$1,(a1)
  007fc: 6700 fe3e              beq.w $0063c  ; slide
  00800: 5289                   addq.l #1,a1
  00802: 51ce ffee              dbf d6,$007f2
  00806: d0fc 0008              adda.w #$0008,a0
  0080a: 51cf ffe4              dbf d7,$007f0
  0080e: 5279 0000 3980         addq.w #1,($003980).l
  00814: 6000 fe26              bra.w $0063c  ; slide

goleft: ; 0x00818
  00818: 41f9 0000 39b0         lea ($0039b0).l,a0
  0081e: 43f9 0000 3aac         lea ($003aac).l,a1
  00824: 4280                   clr.l d0
  00826: 3039 0000 3982         move.w ($003982).l,d0
  0082c: c0fc 000c              mulu.w #$000c,d0
  00830: d1c0                   adda.l d0,a0
  00832: d0f9 0000 3980         adda.w ($003980).l,a0
  00838: 5348                   subq.w #1,a0
  0083a: 7e03                   moveq #3,d7
  0083c: 7c03                   moveq #3,d6
  0083e: 0c18 0001              cmpi.b #$1,(a0)+
  00842: 6608                   bne.s $0084c
  00844: 0c11 0001              cmpi.b #$1,(a1)
  00848: 6700 fdf2              beq.w $0063c  ; slide
  0084c: 5289                   addq.l #1,a1
  0084e: 51ce ffee              dbf d6,$0083e
  00852: d0fc 0008              adda.w #$0008,a0
  00856: 51cf ffe4              dbf d7,$0083c
  0085a: 5379 0000 3980         subq.w #1,($003980).l
  00860: 6000 fdda              bra.w $0063c  ; slide

fixobject: ; 0x00864
  00864: 0c79 0000 0000 3982    cmpi.w #$0,($003982).l
  0086c: 6624                   bne.s $00892
  0086e: 33fc 0001 0000 3990    move.w #$0001,($003990).l
  00876: 2039 0000 3972         move.l ($003972).l,d0
  0087c: b0b9 0000 3964         cmp.l ($003964).l,d0
  00882: 6c0a                   bge.s $0088e
  00884: 23f9 0000 3964 0000 3972 move.l ($003964).l,($003972).l
  0088e: 6000 fdac              bra.w $0063c  ; slide
  00892: 6100 0d90              bsr.w $01624  ; disobj
  00896: 41f9 0000 39b0         lea ($0039b0).l,a0
  0089c: 43f9 0000 3aac         lea ($003aac).l,a1
  008a2: 4280                   clr.l d0
  008a4: 3039 0000 3982         move.w ($003982).l,d0
  008aa: c0fc 000c              mulu.w #$000c,d0
  008ae: d1c0                   adda.l d0,a0
  008b0: d0f9 0000 3980         adda.w ($003980).l,a0
  008b6: 7e03                   moveq #3,d7
  008b8: 7c03                   moveq #3,d6
  008ba: 0c19 0001              cmpi.b #$1,(a1)+
  008be: 6604                   bne.s $008c4
  008c0: 10bc 0001              move.b #$01,(a0)
  008c4: 5288                   addq.l #1,a0
  008c6: 51ce fff2              dbf d6,$008ba
  008ca: 5088                   addq.l #8,a0
  008cc: 51cf ffea              dbf d7,$008b8
  008d0: 2079 0000 89e0         movea.l ($0089e0).l,a0
  008d6: 2279 0000 89dc         movea.l ($0089dc).l,a1
  008dc: 4280                   clr.l d0
  008de: 3039 0000 3982         move.w ($003982).l,d0
  008e4: 0640 0002              addi.w #$2,d0
  008e8: c0fc 0500              mulu.w #$0500,d0
  008ec: d1c0                   adda.l d0,a0
  008ee: d3c0                   adda.l d0,a1
  008f0: 3039 0000 3980         move.w ($003980).l,d0
  008f6: 0640 000c              addi.w #$c,d0
  008fa: 0280 0000 00fe         andi.l #$fe,d0
  00900: e588                   lsl.l #2,d0
  00902: d1c0                   adda.l d0,a0
  00904: d3c0                   adda.l d0,a1
  00906: 3010                   move.w (a0),d0
  00908: 4250                   clr.w (a0)
  0090a: 8168 0002              or.w d0,2(a0)
  0090e: 8169 0002              or.w d0,2(a1)
  00912: 3028 0008              move.w 8(a0),d0
  00916: 4268 0008              clr.w 8(a0)
  0091a: 8168 000a              or.w d0,10(a0)
  0091e: 8169 000a              or.w d0,10(a1)
  00922: 3028 0010              move.w 16(a0),d0
  00926: 4268 0010              clr.w 16(a0)
  0092a: 8168 0012              or.w d0,18(a0)
  0092e: 8169 0012              or.w d0,18(a1)
  00932: d1fc 0000 00a0         adda.l #$000000a0,a0
  00938: d3fc 0000 00a0         adda.l #$000000a0,a1
  0093e: 3010                   move.w (a0),d0
  00940: 4250                   clr.w (a0)
  00942: 8168 0002              or.w d0,2(a0)
  00946: 8169 0002              or.w d0,2(a1)
  0094a: 3028 0008              move.w 8(a0),d0
  0094e: 4268 0008              clr.w 8(a0)
  00952: 8168 000a              or.w d0,10(a0)
  00956: 8169 000a              or.w d0,10(a1)
  0095a: 3028 0010              move.w 16(a0),d0
  0095e: 4268 0010              clr.w 16(a0)
  00962: 8168 0012              or.w d0,18(a0)
  00966: 8169 0012              or.w d0,18(a1)
  0096a: d1fc 0000 00a0         adda.l #$000000a0,a0
  00970: d3fc 0000 00a0         adda.l #$000000a0,a1
  00976: 3010                   move.w (a0),d0
  00978: 4250                   clr.w (a0)
  0097a: 8168 0002              or.w d0,2(a0)
  0097e: 8169 0002              or.w d0,2(a1)
  00982: 3028 0008              move.w 8(a0),d0
  00986: 4268 0008              clr.w 8(a0)
  0098a: 8168 000a              or.w d0,10(a0)
  0098e: 8169 000a              or.w d0,10(a1)
  00992: 3028 0010              move.w 16(a0),d0
  00996: 4268 0010              clr.w 16(a0)
  0099a: 8168 0012              or.w d0,18(a0)
  0099e: 8169 0012              or.w d0,18(a1)
  009a2: d1fc 0000 00a0         adda.l #$000000a0,a0
  009a8: d3fc 0000 00a0         adda.l #$000000a0,a1
  009ae: 3010                   move.w (a0),d0
  009b0: 4250                   clr.w (a0)
  009b2: 8168 0002              or.w d0,2(a0)
  009b6: 8169 0002              or.w d0,2(a1)
  009ba: 3028 0008              move.w 8(a0),d0
  009be: 4268 0008              clr.w 8(a0)
  009c2: 8168 000a              or.w d0,10(a0)
  009c6: 8169 000a              or.w d0,10(a1)
  009ca: 3028 0010              move.w 16(a0),d0
  009ce: 4268 0010              clr.w 16(a0)
  009d2: 8168 0012              or.w d0,18(a0)
  009d6: 8169 0012              or.w d0,18(a1)
  009da: d1fc 0000 00a0         adda.l #$000000a0,a0
  009e0: d3fc 0000 00a0         adda.l #$000000a0,a1
  009e6: 3010                   move.w (a0),d0
  009e8: 4250                   clr.w (a0)
  009ea: 8168 0002              or.w d0,2(a0)
  009ee: 8169 0002              or.w d0,2(a1)
  009f2: 3028 0008              move.w 8(a0),d0
  009f6: 4268 0008              clr.w 8(a0)
  009fa: 8168 000a              or.w d0,10(a0)
  009fe: 8169 000a              or.w d0,10(a1)
  00a02: 3028 0010              move.w 16(a0),d0
  00a06: 4268 0010              clr.w 16(a0)
  00a0a: 8168 0012              or.w d0,18(a0)
  00a0e: 8169 0012              or.w d0,18(a1)
  00a12: d1fc 0000 00a0         adda.l #$000000a0,a0
  00a18: d3fc 0000 00a0         adda.l #$000000a0,a1
  00a1e: 3010                   move.w (a0),d0
  00a20: 4250                   clr.w (a0)
  00a22: 8168 0002              or.w d0,2(a0)
  00a26: 8169 0002              or.w d0,2(a1)
  00a2a: 3028 0008              move.w 8(a0),d0
  00a2e: 4268 0008              clr.w 8(a0)
  00a32: 8168 000a              or.w d0,10(a0)
  00a36: 8169 000a              or.w d0,10(a1)
  00a3a: 3028 0010              move.w 16(a0),d0
  00a3e: 4268 0010              clr.w 16(a0)
  00a42: 8168 0012              or.w d0,18(a0)
  00a46: 8169 0012              or.w d0,18(a1)
  00a4a: d1fc 0000 00a0         adda.l #$000000a0,a0
  00a50: d3fc 0000 00a0         adda.l #$000000a0,a1
  00a56: 3010                   move.w (a0),d0
  00a58: 4250                   clr.w (a0)
  00a5a: 8168 0002              or.w d0,2(a0)
  00a5e: 8169 0002              or.w d0,2(a1)
  00a62: 3028 0008              move.w 8(a0),d0
  00a66: 4268 0008              clr.w 8(a0)
  00a6a: 8168 000a              or.w d0,10(a0)
  00a6e: 8169 000a              or.w d0,10(a1)
  00a72: 3028 0010              move.w 16(a0),d0
  00a76: 4268 0010              clr.w 16(a0)
  00a7a: 8168 0012              or.w d0,18(a0)
  00a7e: 8169 0012              or.w d0,18(a1)
  00a82: d1fc 0000 00a0         adda.l #$000000a0,a0
  00a88: d3fc 0000 00a0         adda.l #$000000a0,a1
  00a8e: 3010                   move.w (a0),d0
  00a90: 4250                   clr.w (a0)
  00a92: 8168 0002              or.w d0,2(a0)
  00a96: 8169 0002              or.w d0,2(a1)
  00a9a: 3028 0008              move.w 8(a0),d0
  00a9e: 4268 0008              clr.w 8(a0)
  00aa2: 8168 000a              or.w d0,10(a0)
  00aa6: 8169 000a              or.w d0,10(a1)
  00aaa: 3028 0010              move.w 16(a0),d0
  00aae: 4268 0010              clr.w 16(a0)
  00ab2: 8168 0012              or.w d0,18(a0)
  00ab6: 8169 0012              or.w d0,18(a1)
  00aba: d1fc 0000 00a0         adda.l #$000000a0,a0
  00ac0: d3fc 0000 00a0         adda.l #$000000a0,a1
  00ac6: 3010                   move.w (a0),d0
  00ac8: 4250                   clr.w (a0)
  00aca: 8168 0002              or.w d0,2(a0)
  00ace: 8169 0002              or.w d0,2(a1)
  00ad2: 3028 0008              move.w 8(a0),d0
  00ad6: 4268 0008              clr.w 8(a0)
  00ada: 8168 000a              or.w d0,10(a0)
  00ade: 8169 000a              or.w d0,10(a1)
  00ae2: 3028 0010              move.w 16(a0),d0
  00ae6: 4268 0010              clr.w 16(a0)
  00aea: 8168 0012              or.w d0,18(a0)
  00aee: 8169 0012              or.w d0,18(a1)
  00af2: d1fc 0000 00a0         adda.l #$000000a0,a0
  00af8: d3fc 0000 00a0         adda.l #$000000a0,a1
  00afe: 3010                   move.w (a0),d0
  00b00: 4250                   clr.w (a0)
  00b02: 8168 0002              or.w d0,2(a0)
  00b06: 8169 0002              or.w d0,2(a1)
  00b0a: 3028 0008              move.w 8(a0),d0
  00b0e: 4268 0008              clr.w 8(a0)
  00b12: 8168 000a              or.w d0,10(a0)
  00b16: 8169 000a              or.w d0,10(a1)
  00b1a: 3028 0010              move.w 16(a0),d0
  00b1e: 4268 0010              clr.w 16(a0)
  00b22: 8168 0012              or.w d0,18(a0)
  00b26: 8169 0012              or.w d0,18(a1)
  00b2a: d1fc 0000 00a0         adda.l #$000000a0,a0
  00b30: d3fc 0000 00a0         adda.l #$000000a0,a1
  00b36: 3010                   move.w (a0),d0
  00b38: 4250                   clr.w (a0)
  00b3a: 8168 0002              or.w d0,2(a0)
  00b3e: 8169 0002              or.w d0,2(a1)
  00b42: 3028 0008              move.w 8(a0),d0
  00b46: 4268 0008              clr.w 8(a0)
  00b4a: 8168 000a              or.w d0,10(a0)
  00b4e: 8169 000a              or.w d0,10(a1)
  00b52: 3028 0010              move.w 16(a0),d0
  00b56: 4268 0010              clr.w 16(a0)
  00b5a: 8168 0012              or.w d0,18(a0)
  00b5e: 8169 0012              or.w d0,18(a1)
  00b62: d1fc 0000 00a0         adda.l #$000000a0,a0
  00b68: d3fc 0000 00a0         adda.l #$000000a0,a1
  00b6e: 3010                   move.w (a0),d0
  00b70: 4250                   clr.w (a0)
  00b72: 8168 0002              or.w d0,2(a0)
  00b76: 8169 0002              or.w d0,2(a1)
  00b7a: 3028 0008              move.w 8(a0),d0
  00b7e: 4268 0008              clr.w 8(a0)
  00b82: 8168 000a              or.w d0,10(a0)
  00b86: 8169 000a              or.w d0,10(a1)
  00b8a: 3028 0010              move.w 16(a0),d0
  00b8e: 4268 0010              clr.w 16(a0)
  00b92: 8168 0012              or.w d0,18(a0)
  00b96: 8169 0012              or.w d0,18(a1)
  00b9a: d1fc 0000 00a0         adda.l #$000000a0,a0
  00ba0: d3fc 0000 00a0         adda.l #$000000a0,a1
  00ba6: 3010                   move.w (a0),d0
  00ba8: 4250                   clr.w (a0)
  00baa: 8168 0002              or.w d0,2(a0)
  00bae: 8169 0002              or.w d0,2(a1)
  00bb2: 3028 0008              move.w 8(a0),d0
  00bb6: 4268 0008              clr.w 8(a0)
  00bba: 8168 000a              or.w d0,10(a0)
  00bbe: 8169 000a              or.w d0,10(a1)
  00bc2: 3028 0010              move.w 16(a0),d0
  00bc6: 4268 0010              clr.w 16(a0)
  00bca: 8168 0012              or.w d0,18(a0)
  00bce: 8169 0012              or.w d0,18(a1)
  00bd2: d1fc 0000 00a0         adda.l #$000000a0,a0
  00bd8: d3fc 0000 00a0         adda.l #$000000a0,a1
  00bde: 3010                   move.w (a0),d0
  00be0: 4250                   clr.w (a0)
  00be2: 8168 0002              or.w d0,2(a0)
  00be6: 8169 0002              or.w d0,2(a1)
  00bea: 3028 0008              move.w 8(a0),d0
  00bee: 4268 0008              clr.w 8(a0)
  00bf2: 8168 000a              or.w d0,10(a0)
  00bf6: 8169 000a              or.w d0,10(a1)
  00bfa: 3028 0010              move.w 16(a0),d0
  00bfe: 4268 0010              clr.w 16(a0)
  00c02: 8168 0012              or.w d0,18(a0)
  00c06: 8169 0012              or.w d0,18(a1)
  00c0a: d1fc 0000 00a0         adda.l #$000000a0,a0
  00c10: d3fc 0000 00a0         adda.l #$000000a0,a1
  00c16: 3010                   move.w (a0),d0
  00c18: 4250                   clr.w (a0)
  00c1a: 8168 0002              or.w d0,2(a0)
  00c1e: 8169 0002              or.w d0,2(a1)
  00c22: 3028 0008              move.w 8(a0),d0
  00c26: 4268 0008              clr.w 8(a0)
  00c2a: 8168 000a              or.w d0,10(a0)
  00c2e: 8169 000a              or.w d0,10(a1)
  00c32: 3028 0010              move.w 16(a0),d0
  00c36: 4268 0010              clr.w 16(a0)
  00c3a: 8168 0012              or.w d0,18(a0)
  00c3e: 8169 0012              or.w d0,18(a1)
  00c42: d1fc 0000 00a0         adda.l #$000000a0,a0
  00c48: d3fc 0000 00a0         adda.l #$000000a0,a1
  00c4e: 3010                   move.w (a0),d0
  00c50: 4250                   clr.w (a0)
  00c52: 8168 0002              or.w d0,2(a0)
  00c56: 8169 0002              or.w d0,2(a1)
  00c5a: 3028 0008              move.w 8(a0),d0
  00c5e: 4268 0008              clr.w 8(a0)
  00c62: 8168 000a              or.w d0,10(a0)
  00c66: 8169 000a              or.w d0,10(a1)
  00c6a: 3028 0010              move.w 16(a0),d0
  00c6e: 4268 0010              clr.w 16(a0)
  00c72: 8168 0012              or.w d0,18(a0)
  00c76: 8169 0012              or.w d0,18(a1)
  00c7a: d1fc 0000 00a0         adda.l #$000000a0,a0
  00c80: d3fc 0000 00a0         adda.l #$000000a0,a1
  00c86: 3010                   move.w (a0),d0
  00c88: 4250                   clr.w (a0)
  00c8a: 8168 0002              or.w d0,2(a0)
  00c8e: 8169 0002              or.w d0,2(a1)
  00c92: 3028 0008              move.w 8(a0),d0
  00c96: 4268 0008              clr.w 8(a0)
  00c9a: 8168 000a              or.w d0,10(a0)
  00c9e: 8169 000a              or.w d0,10(a1)
  00ca2: 3028 0010              move.w 16(a0),d0
  00ca6: 4268 0010              clr.w 16(a0)
  00caa: 8168 0012              or.w d0,18(a0)
  00cae: 8169 0012              or.w d0,18(a1)
  00cb2: d1fc 0000 00a0         adda.l #$000000a0,a0
  00cb8: d3fc 0000 00a0         adda.l #$000000a0,a1
  00cbe: 3010                   move.w (a0),d0
  00cc0: 4250                   clr.w (a0)
  00cc2: 8168 0002              or.w d0,2(a0)
  00cc6: 8169 0002              or.w d0,2(a1)
  00cca: 3028 0008              move.w 8(a0),d0
  00cce: 4268 0008              clr.w 8(a0)
  00cd2: 8168 000a              or.w d0,10(a0)
  00cd6: 8169 000a              or.w d0,10(a1)
  00cda: 3028 0010              move.w 16(a0),d0
  00cde: 4268 0010              clr.w 16(a0)
  00ce2: 8168 0012              or.w d0,18(a0)
  00ce6: 8169 0012              or.w d0,18(a1)
  00cea: d1fc 0000 00a0         adda.l #$000000a0,a0
  00cf0: d3fc 0000 00a0         adda.l #$000000a0,a1
  00cf6: 3010                   move.w (a0),d0
  00cf8: 4250                   clr.w (a0)
  00cfa: 8168 0002              or.w d0,2(a0)
  00cfe: 8169 0002              or.w d0,2(a1)
  00d02: 3028 0008              move.w 8(a0),d0
  00d06: 4268 0008              clr.w 8(a0)
  00d0a: 8168 000a              or.w d0,10(a0)
  00d0e: 8169 000a              or.w d0,10(a1)
  00d12: 3028 0010              move.w 16(a0),d0
  00d16: 4268 0010              clr.w 16(a0)
  00d1a: 8168 0012              or.w d0,18(a0)
  00d1e: 8169 0012              or.w d0,18(a1)
  00d22: d1fc 0000 00a0         adda.l #$000000a0,a0
  00d28: d3fc 0000 00a0         adda.l #$000000a0,a1
  00d2e: 3010                   move.w (a0),d0
  00d30: 4250                   clr.w (a0)
  00d32: 8168 0002              or.w d0,2(a0)
  00d36: 8169 0002              or.w d0,2(a1)
  00d3a: 3028 0008              move.w 8(a0),d0
  00d3e: 4268 0008              clr.w 8(a0)
  00d42: 8168 000a              or.w d0,10(a0)
  00d46: 8169 000a              or.w d0,10(a1)
  00d4a: 3028 0010              move.w 16(a0),d0
  00d4e: 4268 0010              clr.w 16(a0)
  00d52: 8168 0012              or.w d0,18(a0)
  00d56: 8169 0012              or.w d0,18(a1)
  00d5a: d1fc 0000 00a0         adda.l #$000000a0,a0
  00d60: d3fc 0000 00a0         adda.l #$000000a0,a1
  00d66: 3010                   move.w (a0),d0
  00d68: 4250                   clr.w (a0)
  00d6a: 8168 0002              or.w d0,2(a0)
  00d6e: 8169 0002              or.w d0,2(a1)
  00d72: 3028 0008              move.w 8(a0),d0
  00d76: 4268 0008              clr.w 8(a0)
  00d7a: 8168 000a              or.w d0,10(a0)
  00d7e: 8169 000a              or.w d0,10(a1)
  00d82: 3028 0010              move.w 16(a0),d0
  00d86: 4268 0010              clr.w 16(a0)
  00d8a: 8168 0012              or.w d0,18(a0)
  00d8e: 8169 0012              or.w d0,18(a1)
  00d92: d1fc 0000 00a0         adda.l #$000000a0,a0
  00d98: d3fc 0000 00a0         adda.l #$000000a0,a1
  00d9e: 3010                   move.w (a0),d0
  00da0: 4250                   clr.w (a0)
  00da2: 8168 0002              or.w d0,2(a0)
  00da6: 8169 0002              or.w d0,2(a1)
  00daa: 3028 0008              move.w 8(a0),d0
  00dae: 4268 0008              clr.w 8(a0)
  00db2: 8168 000a              or.w d0,10(a0)
  00db6: 8169 000a              or.w d0,10(a1)
  00dba: 3028 0010              move.w 16(a0),d0
  00dbe: 4268 0010              clr.w 16(a0)
  00dc2: 8168 0012              or.w d0,18(a0)
  00dc6: 8169 0012              or.w d0,18(a1)
  00dca: d1fc 0000 00a0         adda.l #$000000a0,a0
  00dd0: d3fc 0000 00a0         adda.l #$000000a0,a1
  00dd6: 3010                   move.w (a0),d0
  00dd8: 4250                   clr.w (a0)
  00dda: 8168 0002              or.w d0,2(a0)
  00dde: 8169 0002              or.w d0,2(a1)
  00de2: 3028 0008              move.w 8(a0),d0
  00de6: 4268 0008              clr.w 8(a0)
  00dea: 8168 000a              or.w d0,10(a0)
  00dee: 8169 000a              or.w d0,10(a1)
  00df2: 3028 0010              move.w 16(a0),d0
  00df6: 4268 0010              clr.w 16(a0)
  00dfa: 8168 0012              or.w d0,18(a0)
  00dfe: 8169 0012              or.w d0,18(a1)
  00e02: d1fc 0000 00a0         adda.l #$000000a0,a0
  00e08: d3fc 0000 00a0         adda.l #$000000a0,a1
  00e0e: 3010                   move.w (a0),d0
  00e10: 4250                   clr.w (a0)
  00e12: 8168 0002              or.w d0,2(a0)
  00e16: 8169 0002              or.w d0,2(a1)
  00e1a: 3028 0008              move.w 8(a0),d0
  00e1e: 4268 0008              clr.w 8(a0)
  00e22: 8168 000a              or.w d0,10(a0)
  00e26: 8169 000a              or.w d0,10(a1)
  00e2a: 3028 0010              move.w 16(a0),d0
  00e2e: 4268 0010              clr.w 16(a0)
  00e32: 8168 0012              or.w d0,18(a0)
  00e36: 8169 0012              or.w d0,18(a1)
  00e3a: d1fc 0000 00a0         adda.l #$000000a0,a0
  00e40: d3fc 0000 00a0         adda.l #$000000a0,a1
  00e46: 3010                   move.w (a0),d0
  00e48: 4250                   clr.w (a0)
  00e4a: 8168 0002              or.w d0,2(a0)
  00e4e: 8169 0002              or.w d0,2(a1)
  00e52: 3028 0008              move.w 8(a0),d0
  00e56: 4268 0008              clr.w 8(a0)
  00e5a: 8168 000a              or.w d0,10(a0)
  00e5e: 8169 000a              or.w d0,10(a1)
  00e62: 3028 0010              move.w 16(a0),d0
  00e66: 4268 0010              clr.w 16(a0)
  00e6a: 8168 0012              or.w d0,18(a0)
  00e6e: 8169 0012              or.w d0,18(a1)
  00e72: d1fc 0000 00a0         adda.l #$000000a0,a0
  00e78: d3fc 0000 00a0         adda.l #$000000a0,a1
  00e7e: 3010                   move.w (a0),d0
  00e80: 4250                   clr.w (a0)
  00e82: 8168 0002              or.w d0,2(a0)
  00e86: 8169 0002              or.w d0,2(a1)
  00e8a: 3028 0008              move.w 8(a0),d0
  00e8e: 4268 0008              clr.w 8(a0)
  00e92: 8168 000a              or.w d0,10(a0)
  00e96: 8169 000a              or.w d0,10(a1)
  00e9a: 3028 0010              move.w 16(a0),d0
  00e9e: 4268 0010              clr.w 16(a0)
  00ea2: 8168 0012              or.w d0,18(a0)
  00ea6: 8169 0012              or.w d0,18(a1)
  00eaa: d1fc 0000 00a0         adda.l #$000000a0,a0
  00eb0: d3fc 0000 00a0         adda.l #$000000a0,a1
  00eb6: 3010                   move.w (a0),d0
  00eb8: 4250                   clr.w (a0)
  00eba: 8168 0002              or.w d0,2(a0)
  00ebe: 8169 0002              or.w d0,2(a1)
  00ec2: 3028 0008              move.w 8(a0),d0
  00ec6: 4268 0008              clr.w 8(a0)
  00eca: 8168 000a              or.w d0,10(a0)
  00ece: 8169 000a              or.w d0,10(a1)
  00ed2: 3028 0010              move.w 16(a0),d0
  00ed6: 4268 0010              clr.w 16(a0)
  00eda: 8168 0012              or.w d0,18(a0)
  00ede: 8169 0012              or.w d0,18(a1)
  00ee2: d1fc 0000 00a0         adda.l #$000000a0,a0
  00ee8: d3fc 0000 00a0         adda.l #$000000a0,a1
  00eee: 3010                   move.w (a0),d0
  00ef0: 4250                   clr.w (a0)
  00ef2: 8168 0002              or.w d0,2(a0)
  00ef6: 8169 0002              or.w d0,2(a1)
  00efa: 3028 0008              move.w 8(a0),d0
  00efe: 4268 0008              clr.w 8(a0)
  00f02: 8168 000a              or.w d0,10(a0)
  00f06: 8169 000a              or.w d0,10(a1)
  00f0a: 3028 0010              move.w 16(a0),d0
  00f0e: 4268 0010              clr.w 16(a0)
  00f12: 8168 0012              or.w d0,18(a0)
  00f16: 8169 0012              or.w d0,18(a1)
  00f1a: d1fc 0000 00a0         adda.l #$000000a0,a0
  00f20: d3fc 0000 00a0         adda.l #$000000a0,a1
  00f26: 3010                   move.w (a0),d0
  00f28: 4250                   clr.w (a0)
  00f2a: 8168 0002              or.w d0,2(a0)
  00f2e: 8169 0002              or.w d0,2(a1)
  00f32: 3028 0008              move.w 8(a0),d0
  00f36: 4268 0008              clr.w 8(a0)
  00f3a: 8168 000a              or.w d0,10(a0)
  00f3e: 8169 000a              or.w d0,10(a1)
  00f42: 3028 0010              move.w 16(a0),d0
  00f46: 4268 0010              clr.w 16(a0)
  00f4a: 8168 0012              or.w d0,18(a0)
  00f4e: 8169 0012              or.w d0,18(a1)
  00f52: d1fc 0000 00a0         adda.l #$000000a0,a0
  00f58: d3fc 0000 00a0         adda.l #$000000a0,a1
  00f5e: 3010                   move.w (a0),d0
  00f60: 4250                   clr.w (a0)
  00f62: 8168 0002              or.w d0,2(a0)
  00f66: 8169 0002              or.w d0,2(a1)
  00f6a: 3028 0008              move.w 8(a0),d0
  00f6e: 4268 0008              clr.w 8(a0)
  00f72: 8168 000a              or.w d0,10(a0)
  00f76: 8169 000a              or.w d0,10(a1)
  00f7a: 3028 0010              move.w 16(a0),d0
  00f7e: 4268 0010              clr.w 16(a0)
  00f82: 8168 0012              or.w d0,18(a0)
  00f86: 8169 0012              or.w d0,18(a1)
  00f8a: d1fc 0000 00a0         adda.l #$000000a0,a0
  00f90: d3fc 0000 00a0         adda.l #$000000a0,a1
  00f96: 3010                   move.w (a0),d0
  00f98: 4250                   clr.w (a0)
  00f9a: 8168 0002              or.w d0,2(a0)
  00f9e: 8169 0002              or.w d0,2(a1)
  00fa2: 3028 0008              move.w 8(a0),d0
  00fa6: 4268 0008              clr.w 8(a0)
  00faa: 8168 000a              or.w d0,10(a0)
  00fae: 8169 000a              or.w d0,10(a1)
  00fb2: 3028 0010              move.w 16(a0),d0
  00fb6: 4268 0010              clr.w 16(a0)
  00fba: 8168 0012              or.w d0,18(a0)
  00fbe: 8169 0012              or.w d0,18(a1)
  00fc2: d1fc 0000 00a0         adda.l #$000000a0,a0
  00fc8: d3fc 0000 00a0         adda.l #$000000a0,a1
  00fce: 3010                   move.w (a0),d0
  00fd0: 4250                   clr.w (a0)
  00fd2: 8168 0002              or.w d0,2(a0)
  00fd6: 8169 0002              or.w d0,2(a1)
  00fda: 3028 0008              move.w 8(a0),d0
  00fde: 4268 0008              clr.w 8(a0)
  00fe2: 8168 000a              or.w d0,10(a0)
  00fe6: 8169 000a              or.w d0,10(a1)
  00fea: 3028 0010              move.w 16(a0),d0
  00fee: 4268 0010              clr.w 16(a0)
  00ff2: 8168 0012              or.w d0,18(a0)
  00ff6: 8169 0012              or.w d0,18(a1)
  00ffa: d1fc 0000 00a0         adda.l #$000000a0,a0
  01000: d3fc 0000 00a0         adda.l #$000000a0,a1
  01006: 4279 0000 3962         clr.w ($003962).l
  0100c: 6100 02d8              bsr.w $012e6  ; linedone
  01010: 6100 02d4              bsr.w $012e6  ; linedone
  01014: 6100 02d0              bsr.w $012e6  ; linedone
  01018: 6100 02cc              bsr.w $012e6  ; linedone
  0101c: 0c79 0004 0000 3962    cmpi.w #$4,($003962).l
  01024: 6624                   bne.s $0104a
  01026: 33fc 0777 0000 8968    move.w #$0777,($008968).l
  0102e: 33fc 0019 0000 3960    move.w #$0019,($003960).l
  01036: 06b9 0000 0050 0000 3964 addi.l #$50,($003964).l
  01040: 06b9 0000 0050 0000 395c addi.l #$50,($00395c).l
  0104a: 6100 03bc              bsr.w $01408  ; disscore
  0104e: 3f3c 0011              move.w #$0011,-(sp)
  01052: 4e4e                   trap #14
  01054: 548f                   addq.l #2,sp
  01056: 0280 0000 0007         andi.l #$7,d0
  0105c: 4281                   clr.l d1
  0105e: 4282                   clr.l d2
  01060: 2239 0000 3988         move.l ($003988).l,d1
  01066: 23c0 0000 3988         move.l d0,($003988).l
  0106c: 23c1 0000 398c         move.l d1,($00398c).l
  01072: 2079 0000 89e0         movea.l ($0089e0).l,a0
  01078: 2279 0000 89dc         movea.l ($0089dc).l,a1
  0107e: d0fc 1e78              adda.w #$1e78,a0
  01082: d2fc 1e78              adda.w #$1e78,a1
  01086: 4250                   clr.w (a0)
  01088: 4251                   clr.w (a1)
  0108a: 4268 0008              clr.w 8(a0)
  0108e: 4269 0008              clr.w 8(a1)
  01092: 4268 00a0              clr.w 160(a0)
  01096: 4269 00a0              clr.w 160(a1)
  0109a: 4268 00a8              clr.w 168(a0)
  0109e: 4269 00a8              clr.w 168(a1)
  010a2: 4268 0140              clr.w 320(a0)
  010a6: 4269 0140              clr.w 320(a1)
  010aa: 4268 0148              clr.w 328(a0)
  010ae: 4269 0148              clr.w 328(a1)
  010b2: 4268 01e0              clr.w 480(a0)
  010b6: 4269 01e0              clr.w 480(a1)
  010ba: 4268 01e8              clr.w 488(a0)
  010be: 4269 01e8              clr.w 488(a1)
  010c2: 4268 0280              clr.w 640(a0)
  010c6: 4269 0280              clr.w 640(a1)
  010ca: 4268 0288              clr.w 648(a0)
  010ce: 4269 0288              clr.w 648(a1)
  010d2: 4268 0320              clr.w 800(a0)
  010d6: 4269 0320              clr.w 800(a1)
  010da: 4268 0328              clr.w 808(a0)
  010de: 4269 0328              clr.w 808(a1)
  010e2: 4268 03c0              clr.w 960(a0)
  010e6: 4269 03c0              clr.w 960(a1)
  010ea: 4268 03c8              clr.w 968(a0)
  010ee: 4269 03c8              clr.w 968(a1)
  010f2: 4268 0460              clr.w 1120(a0)
  010f6: 4269 0460              clr.w 1120(a1)
  010fa: 4268 0468              clr.w 1128(a0)
  010fe: 4269 0468              clr.w 1128(a1)
  01102: 4268 0500              clr.w 1280(a0)
  01106: 4269 0500              clr.w 1280(a1)
  0110a: 4268 0508              clr.w 1288(a0)
  0110e: 4269 0508              clr.w 1288(a1)
  01112: 4268 05a0              clr.w 1440(a0)
  01116: 4269 05a0              clr.w 1440(a1)
  0111a: 4268 05a8              clr.w 1448(a0)
  0111e: 4269 05a8              clr.w 1448(a1)
  01122: 4268 0640              clr.w 1600(a0)
  01126: 4269 0640              clr.w 1600(a1)
  0112a: 4268 0648              clr.w 1608(a0)
  0112e: 4269 0648              clr.w 1608(a1)
  01132: 4268 06e0              clr.w 1760(a0)
  01136: 4269 06e0              clr.w 1760(a1)
  0113a: 4268 06e8              clr.w 1768(a0)
  0113e: 4269 06e8              clr.w 1768(a1)
  01142: 4268 0780              clr.w 1920(a0)
  01146: 4269 0780              clr.w 1920(a1)
  0114a: 4268 0788              clr.w 1928(a0)
  0114e: 4269 0788              clr.w 1928(a1)
  01152: 4268 0820              clr.w 2080(a0)
  01156: 4269 0820              clr.w 2080(a1)
  0115a: 4268 0828              clr.w 2088(a0)
  0115e: 4269 0828              clr.w 2088(a1)
  01162: 4268 08c0              clr.w 2240(a0)
  01166: 4269 08c0              clr.w 2240(a1)
  0116a: 4268 08c8              clr.w 2248(a0)
  0116e: 4269 08c8              clr.w 2248(a1)
  01172: 4268 0960              clr.w 2400(a0)
  01176: 4269 0960              clr.w 2400(a1)
  0117a: 4268 0968              clr.w 2408(a0)
  0117e: 4269 0968              clr.w 2408(a1)
  01182: 4268 0a00              clr.w 2560(a0)
  01186: 4269 0a00              clr.w 2560(a1)
  0118a: 4268 0a08              clr.w 2568(a0)
  0118e: 4269 0a08              clr.w 2568(a1)
  01192: 4268 0aa0              clr.w 2720(a0)
  01196: 4269 0aa0              clr.w 2720(a1)
  0119a: 4268 0aa8              clr.w 2728(a0)
  0119e: 4269 0aa8              clr.w 2728(a1)
  011a2: 4268 0b40              clr.w 2880(a0)
  011a6: 4269 0b40              clr.w 2880(a1)
  011aa: 4268 0b48              clr.w 2888(a0)
  011ae: 4269 0b48              clr.w 2888(a1)
  011b2: 4268 0be0              clr.w 3040(a0)
  011b6: 4269 0be0              clr.w 3040(a1)
  011ba: 4268 0be8              clr.w 3048(a0)
  011be: 4269 0be8              clr.w 3048(a1)
  011c2: 4268 0c80              clr.w 3200(a0)
  011c6: 4269 0c80              clr.w 3200(a1)
  011ca: 4268 0c88              clr.w 3208(a0)
  011ce: 4269 0c88              clr.w 3208(a1)
  011d2: 4268 0d20              clr.w 3360(a0)
  011d6: 4269 0d20              clr.w 3360(a1)
  011da: 4268 0d28              clr.w 3368(a0)
  011de: 4269 0d28              clr.w 3368(a1)
  011e2: 4268 0dc0              clr.w 3520(a0)
  011e6: 4269 0dc0              clr.w 3520(a1)
  011ea: 4268 0dc8              clr.w 3528(a0)
  011ee: 4269 0dc8              clr.w 3528(a1)
  011f2: 4268 0e60              clr.w 3680(a0)
  011f6: 4269 0e60              clr.w 3680(a1)
  011fa: 4268 0e68              clr.w 3688(a0)
  011fe: 4269 0e68              clr.w 3688(a1)
  01202: 4268 0f00              clr.w 3840(a0)
  01206: 4269 0f00              clr.w 3840(a1)
  0120a: 4268 0f08              clr.w 3848(a0)
  0120e: 4269 0f08              clr.w 3848(a1)
  01212: 4268 0fa0              clr.w 4000(a0)
  01216: 4269 0fa0              clr.w 4000(a1)
  0121a: 4268 0fa8              clr.w 4008(a0)
  0121e: 4269 0fa8              clr.w 4008(a1)
  01222: 4268 1040              clr.w 4160(a0)
  01226: 4269 1040              clr.w 4160(a1)
  0122a: 4268 1048              clr.w 4168(a0)
  0122e: 4269 1048              clr.w 4168(a1)
  01232: 4268 10e0              clr.w 4320(a0)
  01236: 4269 10e0              clr.w 4320(a1)
  0123a: 4268 10e8              clr.w 4328(a0)
  0123e: 4269 10e8              clr.w 4328(a1)
  01242: 4268 1180              clr.w 4480(a0)
  01246: 4269 1180              clr.w 4480(a1)
  0124a: 4268 1188              clr.w 4488(a0)
  0124e: 4269 1188              clr.w 4488(a1)
  01252: 4268 1220              clr.w 4640(a0)
  01256: 4269 1220              clr.w 4640(a1)
  0125a: 4268 1228              clr.w 4648(a0)
  0125e: 4269 1228              clr.w 4648(a1)
  01262: 4268 12c0              clr.w 4800(a0)
  01266: 4269 12c0              clr.w 4800(a1)
  0126a: 4268 12c8              clr.w 4808(a0)
  0126e: 4269 12c8              clr.w 4808(a1)
  01272: 4268 1360              clr.w 4960(a0)
  01276: 4269 1360              clr.w 4960(a1)
  0127a: 4268 1368              clr.w 4968(a0)
  0127e: 4269 1368              clr.w 4968(a1)
  01282: 43f9 0000 3abc         lea ($003abc).l,a1
  01288: 2039 0000 3988         move.l ($003988).l,d0
  0128e: e988                   lsl.l #4,d0
  01290: d3c0                   adda.l d0,a1
  01292: 4280                   clr.l d0
  01294: 4281                   clr.l d1
  01296: 323c 1e78              move.w #$1e78,d1
  0129a: 2079 0000 89e0         movea.l ($0089e0).l,a0
  012a0: d1c1                   adda.l d1,a0
  012a2: 2f09                   move.l a1,-(sp)
  012a4: 6100 0558              bsr.w $017fe  ; qwikky
  012a8: 225f                   movea.l (sp)+,a1
  012aa: 2079 0000 89dc         movea.l ($0089dc).l,a0
  012b0: d1c1                   adda.l d1,a0
  012b2: 6100 054a              bsr.w $017fe  ; qwikky
  012b6: 4279 0000 3982         clr.w ($003982).l
  012bc: 33fc 0005 0000 3980    move.w #$0005,($003980).l
  012c4: 41f9 0000 3abc         lea ($003abc).l,a0
  012ca: 2039 0000 398c         move.l ($00398c).l,d0
  012d0: e988                   lsl.l #4,d0
  012d2: d1c0                   adda.l d0,a0
  012d4: 43f9 0000 3aac         lea ($003aac).l,a1
  012da: 22d8                   move.l (a0)+,(a1)+
  012dc: 22d8                   move.l (a0)+,(a1)+
  012de: 22d8                   move.l (a0)+,(a1)+
  012e0: 22d8                   move.l (a0)+,(a1)+
  012e2: 6000 f2ce              bra.w $005b2  ; nomove

linedone: ; 0x012e6
  012e6: 3239 0000 3982         move.w ($003982).l,d1
  012ec: 7e03                   moveq #3,d7
  012ee: 3001                   move.w d1,d0
  012f0: 0641 0001              addi.w #$1,d1
  012f4: b27c 0015              cmp.w #$0015,d1
  012f8: 6724                   beq.s $0131e
  012fa: c0fc 000c              mulu.w #$000c,d0
  012fe: 41f9 0000 39b0         lea ($0039b0).l,a0
  01304: d0c0                   adda.w d0,a0
  01306: 2c3c 0000 000b         move.l #$0000000b,d6
  0130c: 0c18 0001              cmpi.b #$1,(a0)+
  01310: 6608                   bne.s $0131a
  01312: 51ce fff8              dbf d6,$0130c
  01316: 6000 0008              bra.w $01320  ; isline
  0131a: 51cf ffd2              dbf d7,$012ee
  0131e: 4e75                   rts

isline: ; 0x01320
  01320: 3e3c 0005              move.w #$0005,d7
  01324: cef9 0000 395a         mulu.w ($00395a).l,d7
  0132a: 0687 0000 000a         addi.l #$a,d7
  01330: dfb9 0000 3964         add.l d7,($003964).l
  01336: dfb9 0000 395c         add.l d7,($00395c).l
  0133c: 5279 0000 3962         addq.w #1,($003962).l
  01342: 5341                   subq.w #1,d1
  01344: 33c1 0000 3980         move.w d1,($003980).l
  0134a: 5341                   subq.w #1,d1
  0134c: 4287                   clr.l d7
  0134e: 3e01                   move.w d1,d7
  01350: c2fc 000c              mulu.w #$000c,d1
  01354: 41f9 0000 39b0         lea ($0039b0).l,a0
  0135a: d0c1                   adda.w d1,a0
  0135c: 2150 000c              move.l (a0),12(a0)
  01360: 2168 0004 0010         move.l 4(a0),16(a0)
  01366: 2168 0008 0014         move.l 8(a0),20(a0)
  0136c: 91fc 0000 000c         suba.l #$0000000c,a0
  01372: 51cf ffe8              dbf d7,$0135c
  01376: 4280                   clr.l d0
  01378: 4281                   clr.l d1
  0137a: 3239 0000 3980         move.w ($003980).l,d1
  01380: 3001                   move.w d1,d0
  01382: 243c 0000 0a00         move.l #$00000a00,d2
  01388: 0682 0000 0032         addi.l #$32,d2
  0138e: c0fc 0500              mulu.w #$0500,d0
  01392: d480                   add.l d0,d2
  01394: 0482 0000 00a0         subi.l #$a0,d2
  0139a: 2079 0000 89e0         movea.l ($0089e0).l,a0
  013a0: 2279 0000 89dc         movea.l ($0089dc).l,a1
  013a6: d1c2                   adda.l d2,a0
  013a8: d3c2                   adda.l d2,a1
  013aa: e789                   lsl.l #3,d1
  013ac: 5181                   subq.l #8,d1
  013ae: 1168 0001 0501         move.b 1(a0),1281(a0)
  013b4: 1369 0001 0501         move.b 1(a1),1281(a1)
  013ba: 3168 0008 0508         move.w 8(a0),1288(a0)
  013c0: 3369 0008 0508         move.w 8(a1),1288(a1)
  013c6: 3168 0010 0510         move.w 16(a0),1296(a0)
  013cc: 3369 0010 0510         move.w 16(a1),1296(a1)
  013d2: 3168 0018 0518         move.w 24(a0),1304(a0)
  013d8: 3369 0018 0518         move.w 24(a1),1304(a1)
  013de: 3168 0020 0520         move.w 32(a0),1312(a0)
  013e4: 3369 0020 0520         move.w 32(a1),1312(a1)
  013ea: 1168 0028 0528         move.b 40(a0),1320(a0)
  013f0: 1369 0028 0528         move.b 40(a1),1320(a1)
  013f6: 91fc 0000 00a0         suba.l #$000000a0,a0
  013fc: 93fc 0000 00a0         suba.l #$000000a0,a1
  01402: 51c9 ffaa              dbf d1,$013ae
  01406: 4e75                   rts

disscore: ; 0x01408
  01408: 2039 0000 3964         move.l ($003964).l,d0
  0140e: 41f9 0000 3968         lea ($003968).l,a0
  01414: 20fc 2020 2020         move.l #$20202020,(a0)+
  0141a: 30fc 2020              move.w #$2020,(a0)+
  0141e: 4250                   clr.w (a0)
  01420: 243c 0000 0010         move.l #$00000010,d2
  01426: b0bc 0000 000a         cmp.l #$0000000a,d0
  0142c: 6d1a                   blt.s $01448
  0142e: 81fc 000a              divs.w #$000a,d0
  01432: 2200                   move.l d0,d1
  01434: 0281 0000 ffff         andi.l #$ffff,d1
  0143a: e4a8                   lsr.l d2,d0
  0143c: 0680 0000 0030         addi.l #$30,d0
  01442: 1100                   move.b d0,-(a0)
  01444: 2001                   move.l d1,d0
  01446: 60de                   bra.s $01426
  01448: 0680 0000 0030         addi.l #$30,d0
  0144e: 1100                   move.b d0,-(a0)
  01450: 43f9 0000 3969         lea ($003969).l,a1
  01456: 2479 0000 89e0         movea.l ($0089e0).l,a2
  0145c: 2679 0000 89dc         movea.l ($0089dc).l,a3
  01462: d5fc 0000 45d0         adda.l #$000045d0,a2
  01468: d7fc 0000 45d0         adda.l #$000045d0,a3
  0146e: 2e3c 0000 0004         move.l #$00000004,d7

loop1: ; 0x01474
  01474: 41f9 0001 53f2         lea ($0153f2).l,a0
  0147a: 4280                   clr.l d0
  0147c: 1019                   move.b (a1)+,d0
  0147e: eb88                   lsl.l #5,d0
  01480: d1c0                   adda.l d0,a0
  01482: 3490                   move.w (a0),(a2)
  01484: 3698                   move.w (a0)+,(a3)
  01486: 3550 00a0              move.w (a0),160(a2)
  0148a: 3758 00a0              move.w (a0)+,160(a3)
  0148e: 3550 0140              move.w (a0),320(a2)
  01492: 3758 0140              move.w (a0)+,320(a3)
  01496: 3550 01e0              move.w (a0),480(a2)
  0149a: 3758 01e0              move.w (a0)+,480(a3)
  0149e: 3550 0280              move.w (a0),640(a2)
  014a2: 3758 0280              move.w (a0)+,640(a3)
  014a6: 3550 0320              move.w (a0),800(a2)
  014aa: 3758 0320              move.w (a0)+,800(a3)
  014ae: 3550 03c0              move.w (a0),960(a2)
  014b2: 3758 03c0              move.w (a0)+,960(a3)
  014b6: 3550 0460              move.w (a0),1120(a2)
  014ba: 3758 0460              move.w (a0)+,1120(a3)
  014be: 3550 0500              move.w (a0),1280(a2)
  014c2: 3758 0500              move.w (a0)+,1280(a3)
  014c6: 3550 05a0              move.w (a0),1440(a2)
  014ca: 3758 05a0              move.w (a0)+,1440(a3)
  014ce: 3550 0640              move.w (a0),1600(a2)
  014d2: 3758 0640              move.w (a0)+,1600(a3)
  014d6: 3550 06e0              move.w (a0),1760(a2)
  014da: 3758 06e0              move.w (a0)+,1760(a3)
  014de: 3550 0780              move.w (a0),1920(a2)
  014e2: 3758 0780              move.w (a0)+,1920(a3)
  014e6: 3550 0820              move.w (a0),2080(a2)
  014ea: 3758 0820              move.w (a0)+,2080(a3)
  014ee: 3550 08c0              move.w (a0),2240(a2)
  014f2: 3758 08c0              move.w (a0)+,2240(a3)
  014f6: 3550 0960              move.w (a0),2400(a2)
  014fa: 3758 0960              move.w (a0)+,2400(a3)
  014fe: 508a                   addq.l #8,a2
  01500: 508b                   addq.l #8,a3
  01502: 51cf ff70              dbf d7,$01474

gamelevel: ; 0x01506
  01506: 0cb9 0000 03e8 0000 395c cmpi.l #$3e8,($00395c).l
  01510: 6c02                   bge.s $01514
  01512: 6068                   bra.s $0157c  ; lret
  01514: 42b9 0000 395c         clr.l ($00395c).l
  0151a: 5279 0000 395a         addq.w #1,($00395a).l
  01520: 0c79 0007 0000 395a    cmpi.w #$7,($00395a).l
  01528: 6608                   bne.s $01532  ; setlev
  0152a: 33fc 0006 0000 395a    move.w #$0006,($00395a).l

setlev: ; 0x01532
  01532: 41fa f022              lea $00556(pc),a0
  01536: 0c79 0002 0000 395a    cmpi.w #$2,($00395a).l
  0153e: 6604                   bne.s $01544
  01540: 30bc 001f              move.w #$001f,(a0)
  01544: 0c79 0003 0000 395a    cmpi.w #$3,($00395a).l
  0154c: 6604                   bne.s $01552
  0154e: 30bc 000f              move.w #$000f,(a0)
  01552: 0c79 0004 0000 395a    cmpi.w #$4,($00395a).l
  0155a: 6604                   bne.s $01560
  0155c: 30bc 0007              move.w #$0007,(a0)
  01560: 0c79 0005 0000 395a    cmpi.w #$5,($00395a).l
  01568: 6604                   bne.s $0156e
  0156a: 30bc 0003              move.w #$0003,(a0)
  0156e: 0c79 0006 0000 395a    cmpi.w #$6,($00395a).l
  01576: 6604                   bne.s $0157c  ; lret
  01578: 30bc 0001              move.w #$0001,(a0)

lret: ; 0x0157c
  0157c: 2079 0000 89e0         movea.l ($0089e0).l,a0
  01582: 2279 0000 89dc         movea.l ($0089dc).l,a1
  01588: d1fc 0000 2db0         adda.l #$00002db0,a0
  0158e: d3fc 0000 2db0         adda.l #$00002db0,a1
  01594: 45f9 0001 59f2         lea ($0159f2).l,a2
  0159a: 4280                   clr.l d0
  0159c: 3039 0000 395a         move.w ($00395a).l,d0
  015a2: eb88                   lsl.l #5,d0
  015a4: d5c0                   adda.l d0,a2
  015a6: 3092                   move.w (a2),(a0)
  015a8: 329a                   move.w (a2)+,(a1)
  015aa: 3152 00a0              move.w (a2),160(a0)
  015ae: 335a 00a0              move.w (a2)+,160(a1)
  015b2: 3152 0140              move.w (a2),320(a0)
  015b6: 335a 0140              move.w (a2)+,320(a1)
  015ba: 3152 01e0              move.w (a2),480(a0)
  015be: 335a 01e0              move.w (a2)+,480(a1)
  015c2: 3152 0280              move.w (a2),640(a0)
  015c6: 335a 0280              move.w (a2)+,640(a1)
  015ca: 3152 0320              move.w (a2),800(a0)
  015ce: 335a 0320              move.w (a2)+,800(a1)
  015d2: 3152 03c0              move.w (a2),960(a0)
  015d6: 335a 03c0              move.w (a2)+,960(a1)
  015da: 3152 0460              move.w (a2),1120(a0)
  015de: 335a 0460              move.w (a2)+,1120(a1)
  015e2: 3152 0500              move.w (a2),1280(a0)
  015e6: 335a 0500              move.w (a2)+,1280(a1)
  015ea: 3152 05a0              move.w (a2),1440(a0)
  015ee: 335a 05a0              move.w (a2)+,1440(a1)
  015f2: 3152 0640              move.w (a2),1600(a0)
  015f6: 335a 0640              move.w (a2)+,1600(a1)
  015fa: 3152 06e0              move.w (a2),1760(a0)
  015fe: 335a 06e0              move.w (a2)+,1760(a1)
  01602: 3152 0780              move.w (a2),1920(a0)
  01606: 335a 0780              move.w (a2)+,1920(a1)
  0160a: 3152 0820              move.w (a2),2080(a0)
  0160e: 335a 0820              move.w (a2)+,2080(a1)
  01612: 3152 08c0              move.w (a2),2240(a0)
  01616: 335a 08c0              move.w (a2)+,2240(a1)
  0161a: 3152 0960              move.w (a2),2400(a0)
  0161e: 335a 0960              move.w (a2)+,2400(a1)
  01622: 4e75                   rts

disobj: ; 0x01624
  01624: 2079 0000 397c         movea.l ($00397c).l,a0
  0162a: 4250                   clr.w (a0)
  0162c: 4268 0008              clr.w 8(a0)
  01630: 4268 0010              clr.w 16(a0)
  01634: 4268 00a0              clr.w 160(a0)
  01638: 4268 00a8              clr.w 168(a0)
  0163c: 4268 00b0              clr.w 176(a0)
  01640: 4268 0140              clr.w 320(a0)
  01644: 4268 0148              clr.w 328(a0)
  01648: 4268 0150              clr.w 336(a0)
  0164c: 4268 01e0              clr.w 480(a0)
  01650: 4268 01e8              clr.w 488(a0)
  01654: 4268 01f0              clr.w 496(a0)
  01658: 4268 0280              clr.w 640(a0)
  0165c: 4268 0288              clr.w 648(a0)
  01660: 4268 0290              clr.w 656(a0)
  01664: 4268 0320              clr.w 800(a0)
  01668: 4268 0328              clr.w 808(a0)
  0166c: 4268 0330              clr.w 816(a0)
  01670: 4268 03c0              clr.w 960(a0)
  01674: 4268 03c8              clr.w 968(a0)
  01678: 4268 03d0              clr.w 976(a0)
  0167c: 4268 0460              clr.w 1120(a0)
  01680: 4268 0468              clr.w 1128(a0)
  01684: 4268 0470              clr.w 1136(a0)
  01688: 4268 0500              clr.w 1280(a0)
  0168c: 4268 0508              clr.w 1288(a0)
  01690: 4268 0510              clr.w 1296(a0)
  01694: 4268 05a0              clr.w 1440(a0)
  01698: 4268 05a8              clr.w 1448(a0)
  0169c: 4268 05b0              clr.w 1456(a0)
  016a0: 4268 0640              clr.w 1600(a0)
  016a4: 4268 0648              clr.w 1608(a0)
  016a8: 4268 0650              clr.w 1616(a0)
  016ac: 4268 06e0              clr.w 1760(a0)
  016b0: 4268 06e8              clr.w 1768(a0)
  016b4: 4268 06f0              clr.w 1776(a0)
  016b8: 4268 0780              clr.w 1920(a0)
  016bc: 4268 0788              clr.w 1928(a0)
  016c0: 4268 0790              clr.w 1936(a0)
  016c4: 4268 0820              clr.w 2080(a0)
  016c8: 4268 0828              clr.w 2088(a0)
  016cc: 4268 0830              clr.w 2096(a0)
  016d0: 4268 08c0              clr.w 2240(a0)
  016d4: 4268 08c8              clr.w 2248(a0)
  016d8: 4268 08d0              clr.w 2256(a0)
  016dc: 4268 0960              clr.w 2400(a0)
  016e0: 4268 0968              clr.w 2408(a0)
  016e4: 4268 0970              clr.w 2416(a0)
  016e8: 4268 0a00              clr.w 2560(a0)
  016ec: 4268 0a08              clr.w 2568(a0)
  016f0: 4268 0a10              clr.w 2576(a0)
  016f4: 4268 0aa0              clr.w 2720(a0)
  016f8: 4268 0aa8              clr.w 2728(a0)
  016fc: 4268 0ab0              clr.w 2736(a0)
  01700: 4268 0b40              clr.w 2880(a0)
  01704: 4268 0b48              clr.w 2888(a0)
  01708: 4268 0b50              clr.w 2896(a0)
  0170c: 4268 0be0              clr.w 3040(a0)
  01710: 4268 0be8              clr.w 3048(a0)
  01714: 4268 0bf0              clr.w 3056(a0)
  01718: 4268 0c80              clr.w 3200(a0)
  0171c: 4268 0c88              clr.w 3208(a0)
  01720: 4268 0c90              clr.w 3216(a0)
  01724: 4268 0d20              clr.w 3360(a0)
  01728: 4268 0d28              clr.w 3368(a0)
  0172c: 4268 0d30              clr.w 3376(a0)
  01730: 4268 0dc0              clr.w 3520(a0)
  01734: 4268 0dc8              clr.w 3528(a0)
  01738: 4268 0dd0              clr.w 3536(a0)
  0173c: 4268 0e60              clr.w 3680(a0)
  01740: 4268 0e68              clr.w 3688(a0)
  01744: 4268 0e70              clr.w 3696(a0)
  01748: 4268 0f00              clr.w 3840(a0)
  0174c: 4268 0f08              clr.w 3848(a0)
  01750: 4268 0f10              clr.w 3856(a0)
  01754: 4268 0fa0              clr.w 4000(a0)
  01758: 4268 0fa8              clr.w 4008(a0)
  0175c: 4268 0fb0              clr.w 4016(a0)
  01760: 4268 1040              clr.w 4160(a0)
  01764: 4268 1048              clr.w 4168(a0)
  01768: 4268 1050              clr.w 4176(a0)
  0176c: 4268 10e0              clr.w 4320(a0)
  01770: 4268 10e8              clr.w 4328(a0)
  01774: 4268 10f0              clr.w 4336(a0)
  01778: 4268 1180              clr.w 4480(a0)
  0177c: 4268 1188              clr.w 4488(a0)
  01780: 4268 1190              clr.w 4496(a0)
  01784: 4268 1220              clr.w 4640(a0)
  01788: 4268 1228              clr.w 4648(a0)
  0178c: 4268 1230              clr.w 4656(a0)
  01790: 4268 12c0              clr.w 4800(a0)
  01794: 4268 12c8              clr.w 4808(a0)
  01798: 4268 12d0              clr.w 4816(a0)
  0179c: 4268 1360              clr.w 4960(a0)
  017a0: 4268 1368              clr.w 4968(a0)
  017a4: 4268 1370              clr.w 4976(a0)
  017a8: 23f9 0000 3978 0000 397c move.l ($003978).l,($00397c).l
  017b2: 2079 0000 89e0         movea.l ($0089e0).l,a0
  017b8: 43f9 0000 3aac         lea ($003aac).l,a1
  017be: 4280                   clr.l d0
  017c0: 3039 0000 3982         move.w ($003982).l,d0
  017c6: 0640 0002              addi.w #$2,d0
  017ca: c0fc 0500              mulu.w #$0500,d0
  017ce: d1c0                   adda.l d0,a0
  017d0: 3039 0000 3980         move.w ($003980).l,d0
  017d6: 0640 000c              addi.w #$c,d0
  017da: 0280 0000 00fe         andi.l #$fe,d0
  017e0: e588                   lsl.l #2,d0
  017e2: d1c0                   adda.l d0,a0
  017e4: 23c8 0000 3978         move.l a0,($003978).l
  017ea: 3e39 0000 3980         move.w ($003980).l,d7
  017f0: 0647 000c              addi.w #$c,d7
  017f4: 0247 0001              andi.w #$1,d7
  017f8: 4a07                   tst.b d7
  017fa: 6600 00e6              bne.w $018e2  ; disoff

qwikky: ; 0x017fe
  017fe: 7e03                   moveq #3,d7

dislp1: ; 0x01800
  01800: 1019                   move.b (a1)+,d0
  01802: 4a00                   tst.b d0
  01804: 672e                   beq.s $01834
  01806: 10bc 00ff              move.b #$ff,(a0)
  0180a: 117c 00ff 00a0         move.b #$ff,160(a0)
  01810: 117c 00ff 0140         move.b #$ff,320(a0)
  01816: 117c 00ff 01e0         move.b #$ff,480(a0)
  0181c: 117c 00ff 0280         move.b #$ff,640(a0)
  01822: 117c 00ff 0320         move.b #$ff,800(a0)
  01828: 117c 00ff 03c0         move.b #$ff,960(a0)
  0182e: 117c 00ff 0460         move.b #$ff,1120(a0)
  01834: 1019                   move.b (a1)+,d0
  01836: 4a00                   tst.b d0
  01838: 6730                   beq.s $0186a
  0183a: 117c 00ff 0001         move.b #$ff,1(a0)
  01840: 117c 00ff 00a1         move.b #$ff,161(a0)
  01846: 117c 00ff 0141         move.b #$ff,321(a0)
  0184c: 117c 00ff 01e1         move.b #$ff,481(a0)
  01852: 117c 00ff 0281         move.b #$ff,641(a0)
  01858: 117c 00ff 0321         move.b #$ff,801(a0)
  0185e: 117c 00ff 03c1         move.b #$ff,961(a0)
  01864: 117c 00ff 0461         move.b #$ff,1121(a0)
  0186a: 1019                   move.b (a1)+,d0
  0186c: 4a00                   tst.b d0
  0186e: 6730                   beq.s $018a0
  01870: 117c 00ff 0008         move.b #$ff,8(a0)
  01876: 117c 00ff 00a8         move.b #$ff,168(a0)
  0187c: 117c 00ff 0148         move.b #$ff,328(a0)
  01882: 117c 00ff 01e8         move.b #$ff,488(a0)
  01888: 117c 00ff 0288         move.b #$ff,648(a0)
  0188e: 117c 00ff 0328         move.b #$ff,808(a0)
  01894: 117c 00ff 03c8         move.b #$ff,968(a0)
  0189a: 117c 00ff 0468         move.b #$ff,1128(a0)
  018a0: 1019                   move.b (a1)+,d0
  018a2: 4a00                   tst.b d0
  018a4: 6730                   beq.s $018d6
  018a6: 117c 00ff 0009         move.b #$ff,9(a0)
  018ac: 117c 00ff 00a9         move.b #$ff,169(a0)
  018b2: 117c 00ff 0149         move.b #$ff,329(a0)
  018b8: 117c 00ff 01e9         move.b #$ff,489(a0)
  018be: 117c 00ff 0289         move.b #$ff,649(a0)
  018c4: 117c 00ff 0329         move.b #$ff,809(a0)
  018ca: 117c 00ff 03c9         move.b #$ff,969(a0)
  018d0: 117c 00ff 0469         move.b #$ff,1129(a0)
  018d6: d1fc 0000 0500         adda.l #$00000500,a0
  018dc: 51cf ff22              dbf d7,$01800
  018e0: 4e75                   rts

disoff: ; 0x018e2
  018e2: 7e03                   moveq #3,d7

dislp2: ; 0x018e4
  018e4: 1019                   move.b (a1)+,d0
  018e6: 4a00                   tst.b d0
  018e8: 6730                   beq.s $0191a
  018ea: 117c 00ff 0001         move.b #$ff,1(a0)
  018f0: 117c 00ff 00a1         move.b #$ff,161(a0)
  018f6: 117c 00ff 0141         move.b #$ff,321(a0)
  018fc: 117c 00ff 01e1         move.b #$ff,481(a0)
  01902: 117c 00ff 0281         move.b #$ff,641(a0)
  01908: 117c 00ff 0321         move.b #$ff,801(a0)
  0190e: 117c 00ff 03c1         move.b #$ff,961(a0)
  01914: 117c 00ff 0461         move.b #$ff,1121(a0)
  0191a: 1019                   move.b (a1)+,d0
  0191c: 4a00                   tst.b d0
  0191e: 6730                   beq.s $01950
  01920: 117c 00ff 0008         move.b #$ff,8(a0)
  01926: 117c 00ff 00a8         move.b #$ff,168(a0)
  0192c: 117c 00ff 0148         move.b #$ff,328(a0)
  01932: 117c 00ff 01e8         move.b #$ff,488(a0)
  01938: 117c 00ff 0288         move.b #$ff,648(a0)
  0193e: 117c 00ff 0328         move.b #$ff,808(a0)
  01944: 117c 00ff 03c8         move.b #$ff,968(a0)
  0194a: 117c 00ff 0468         move.b #$ff,1128(a0)
  01950: 1019                   move.b (a1)+,d0
  01952: 4a00                   tst.b d0
  01954: 6730                   beq.s $01986
  01956: 117c 00ff 0009         move.b #$ff,9(a0)
  0195c: 117c 00ff 00a9         move.b #$ff,169(a0)
  01962: 117c 00ff 0149         move.b #$ff,329(a0)
  01968: 117c 00ff 01e9         move.b #$ff,489(a0)
  0196e: 117c 00ff 0289         move.b #$ff,649(a0)
  01974: 117c 00ff 0329         move.b #$ff,809(a0)
  0197a: 117c 00ff 03c9         move.b #$ff,969(a0)
  01980: 117c 00ff 0469         move.b #$ff,1129(a0)
  01986: 1019                   move.b (a1)+,d0
  01988: 4a00                   tst.b d0
  0198a: 6730                   beq.s $019bc
  0198c: 117c 00ff 0010         move.b #$ff,16(a0)
  01992: 117c 00ff 00b0         move.b #$ff,176(a0)
  01998: 117c 00ff 0150         move.b #$ff,336(a0)
  0199e: 117c 00ff 01f0         move.b #$ff,496(a0)
  019a4: 117c 00ff 0290         move.b #$ff,656(a0)
  019aa: 117c 00ff 0330         move.b #$ff,816(a0)
  019b0: 117c 00ff 03d0         move.b #$ff,976(a0)
  019b6: 117c 00ff 0470         move.b #$ff,1136(a0)
  019bc: d1fc 0000 0500         adda.l #$00000500,a0
  019c2: 51cf ff20              dbf d7,$018e4
  019c6: 4e75                   rts

textdis: ; 0x019c8
  019c8: 41f9 0003 9484         lea ($039484).l,a0
  019ce: 0c90 0000 0000         cmpi.l #$0,(a0)
  019d4: 6700 0084              beq.w $01a5a  ; curs1
  019d8: 2258                   movea.l (a0)+,a1
  019da: 2298                   move.l (a0)+,(a1)
  019dc: d3fc 0000 00a0         adda.l #$000000a0,a1
  019e2: 2298                   move.l (a0)+,(a1)
  019e4: d3fc 0000 00a0         adda.l #$000000a0,a1
  019ea: 2298                   move.l (a0)+,(a1)
  019ec: d3fc 0000 00a0         adda.l #$000000a0,a1
  019f2: 2298                   move.l (a0)+,(a1)
  019f4: d3fc 0000 00a0         adda.l #$000000a0,a1
  019fa: 2298                   move.l (a0)+,(a1)
  019fc: d3fc 0000 00a0         adda.l #$000000a0,a1
  01a02: 2298                   move.l (a0)+,(a1)
  01a04: d3fc 0000 00a0         adda.l #$000000a0,a1
  01a0a: 2298                   move.l (a0)+,(a1)
  01a0c: d3fc 0000 00a0         adda.l #$000000a0,a1
  01a12: 2298                   move.l (a0)+,(a1)
  01a14: d3fc 0000 00a0         adda.l #$000000a0,a1
  01a1a: 2298                   move.l (a0)+,(a1)
  01a1c: d3fc 0000 00a0         adda.l #$000000a0,a1
  01a22: 2298                   move.l (a0)+,(a1)
  01a24: d3fc 0000 00a0         adda.l #$000000a0,a1
  01a2a: 2298                   move.l (a0)+,(a1)
  01a2c: d3fc 0000 00a0         adda.l #$000000a0,a1
  01a32: 2298                   move.l (a0)+,(a1)
  01a34: d3fc 0000 00a0         adda.l #$000000a0,a1
  01a3a: 2298                   move.l (a0)+,(a1)
  01a3c: d3fc 0000 00a0         adda.l #$000000a0,a1
  01a42: 2298                   move.l (a0)+,(a1)
  01a44: d3fc 0000 00a0         adda.l #$000000a0,a1
  01a4a: 2298                   move.l (a0)+,(a1)
  01a4c: d3fc 0000 00a0         adda.l #$000000a0,a1
  01a52: 2298                   move.l (a0)+,(a1)
  01a54: d3fc 0000 00a0         adda.l #$000000a0,a1

curs1: ; 0x01a5a
  01a5a: 0c79 0000 0000 8a20    cmpi.w #$0,($008a20).l
  01a62: 6700 012e              beq.w $01b92  ; curs2
  01a66: 5379 0000 8a20         subq.w #1,($008a20).l
  01a6c: 2079 0000 89e0         movea.l ($0089e0).l,a0
  01a72: 2279 0000 89dc         movea.l ($0089dc).l,a1
  01a78: d1fc 0000 7f80         adda.l #$00007f80,a0
  01a7e: d3fc 0000 7f80         adda.l #$00007f80,a1
  01a84: 2e3c 0000 0021         move.l #$00000021,d7

coplp: ; 0x01a8a
  01a8a: 30a8 00a0              move.w 160(a0),(a0)
  01a8e: 32a8 00a0              move.w 160(a0),(a1)
  01a92: 3168 00a8 0008         move.w 168(a0),8(a0)
  01a98: 3368 00a8 0008         move.w 168(a0),8(a1)
  01a9e: 3168 00b0 0010         move.w 176(a0),16(a0)
  01aa4: 3368 00b0 0010         move.w 176(a0),16(a1)
  01aaa: 3168 00b8 0018         move.w 184(a0),24(a0)
  01ab0: 3368 00b8 0018         move.w 184(a0),24(a1)
  01ab6: 3168 00c0 0020         move.w 192(a0),32(a0)
  01abc: 3368 00c0 0020         move.w 192(a0),32(a1)
  01ac2: 3168 00c8 0028         move.w 200(a0),40(a0)
  01ac8: 3368 00c8 0028         move.w 200(a0),40(a1)
  01ace: 3168 00d0 0030         move.w 208(a0),48(a0)
  01ad4: 3368 00d0 0030         move.w 208(a0),48(a1)
  01ada: 3168 00d8 0038         move.w 216(a0),56(a0)
  01ae0: 3368 00d8 0038         move.w 216(a0),56(a1)
  01ae6: 3168 00e0 0040         move.w 224(a0),64(a0)
  01aec: 3368 00e0 0040         move.w 224(a0),64(a1)
  01af2: 3168 00e8 0048         move.w 232(a0),72(a0)
  01af8: 3368 00e8 0048         move.w 232(a0),72(a1)
  01afe: 3168 00f0 0050         move.w 240(a0),80(a0)
  01b04: 3368 00f0 0050         move.w 240(a0),80(a1)
  01b0a: 3168 00f8 0058         move.w 248(a0),88(a0)
  01b10: 3368 00f8 0058         move.w 248(a0),88(a1)
  01b16: 3168 0100 0060         move.w 256(a0),96(a0)
  01b1c: 3368 0100 0060         move.w 256(a0),96(a1)
  01b22: 3168 0108 0068         move.w 264(a0),104(a0)
  01b28: 3368 0108 0068         move.w 264(a0),104(a1)
  01b2e: 3168 0110 0070         move.w 272(a0),112(a0)
  01b34: 3368 0110 0070         move.w 272(a0),112(a1)
  01b3a: 3168 0118 0078         move.w 280(a0),120(a0)
  01b40: 3368 0118 0078         move.w 280(a0),120(a1)
  01b46: 3168 0120 0080         move.w 288(a0),128(a0)
  01b4c: 3368 0120 0080         move.w 288(a0),128(a1)
  01b52: 3168 0128 0088         move.w 296(a0),136(a0)
  01b58: 3368 0128 0088         move.w 296(a0),136(a1)
  01b5e: 3168 0130 0090         move.w 304(a0),144(a0)
  01b64: 3368 0130 0090         move.w 304(a0),144(a1)
  01b6a: d1fc 0000 00a0         adda.l #$000000a0,a0
  01b70: d3fc 0000 00a0         adda.l #$000000a0,a1
  01b76: 51cf ff12              dbf d7,$01a8a
  01b7a: 0c79 0000 0000 8a20    cmpi.w #$0,($008a20).l
  01b82: 660e                   bne.s $01b92  ; curs2
  01b84: 4279 0000 8a46         clr.w ($008a46).l
  01b8a: 33fc 00cd 0000 8a48    move.w #$00cd,($008a48).l

curs2: ; 0x01b92
  01b92: 0479 0001 0000 8a1c    subi.w #$1,($008a1c).l
  01b9a: 0c79 0000 0000 8a1c    cmpi.w #$0,($008a1c).l
  01ba2: 6600 03fe              bne.w $01fa2  ; cursrout
  01ba6: 33fc 000a 0000 8a1c    move.w #$000a,($008a1c).l
  01bae: 2a79 0000 8a30         movea.l ($008a30).l,a5
  01bb4: 4280                   clr.l d0
  01bb6: 0c15 0000              cmpi.b #$0,(a5)
  01bba: 660e                   bne.s $01bca
  01bbc: 23fc 0000 b350 0000 8a30 move.l #$0000b350,($008a30).l
  01bc6: 6000 03da              bra.w $01fa2  ; cursrout
  01bca: 101d                   move.b (a5)+,d0
  01bcc: 23cd 0000 8a30         move.l a5,($008a30).l
  01bd2: b03c 000a              cmp.b #$0a,d0
  01bd6: 661e                   bne.s $01bf6  ; n.1
  01bd8: 3039 0000 8a48         move.w ($008a48).l,d0
  01bde: 0640 0011              addi.w #$11,d0
  01be2: b07c 00f0              cmp.w #$00f0,d0
  01be6: 6d00 0004              blt.w $01bec
  01bea: 4240                   clr.w d0
  01bec: 33c0 0000 8a48         move.w d0,($008a48).l
  01bf2: 6000 03ae              bra.w $01fa2  ; cursrout

n.1: ; 0x01bf6
  01bf6: b03c 000d              cmp.b #$0d,d0
  01bfa: 660c                   bne.s $01c08  ; n.2
  01bfc: 33fc 0000 0000 8a46    move.w #$0000,($008a46).l
  01c04: 6000 039c              bra.w $01fa2  ; cursrout

n.2: ; 0x01c08
  01c08: b03c 000b              cmp.b #$0b,d0
  01c0c: 660c                   bne.s $01c1a  ; n.3
  01c0e: 33fc 0032 0000 8a1c    move.w #$0032,($008a1c).l
  01c16: 6000 038a              bra.w $01fa2  ; cursrout

n.3: ; 0x01c1a
  01c1a: b03c 000c              cmp.b #$0c,d0
  01c1e: 6610                   bne.s $01c30  ; n.4
  01c20: 33fc 003c 0000 8a1c    move.w #$003c,($008a1c).l
  01c28: 33fc 002d 0000 8a20    move.w #$002d,($008a20).l

n.4: ; 0x01c30
  01c30: 4bf9 0001 53f2         lea ($0153f2).l,a5
  01c36: eb88                   lsl.l #5,d0
  01c38: dbc0                   adda.l d0,a5
  01c3a: 2079 0000 89dc         movea.l ($0089dc).l,a0
  01c40: 2279 0000 89e0         movea.l ($0089e0).l,a1
  01c46: 3039 0000 8a48         move.w ($008a48).l,d0
  01c4c: c0fc 00a0              mulu.w #$00a0,d0
  01c50: d1c0                   adda.l d0,a0
  01c52: d3c0                   adda.l d0,a1
  01c54: 4280                   clr.l d0
  01c56: 3039 0000 8a46         move.w ($008a46).l,d0
  01c5c: e748                   lsl.w #3,d0
  01c5e: 0679 0001 0000 8a46    addi.w #$1,($008a46).l
  01c66: 0c79 0014 0000 8a46    cmpi.w #$14,($008a46).l
  01c6e: 6606                   bne.s $01c76
  01c70: 4279 0000 8a46         clr.w ($008a46).l
  01c76: d1c0                   adda.l d0,a0
  01c78: d3c0                   adda.l d0,a1
  01c7a: 4280                   clr.l d0
  01c7c: 4281                   clr.l d1
  01c7e: 301d                   move.w (a5)+,d0
  01c80: 3200                   move.w d0,d1
  01c82: 4641                   not.w d1
  01c84: c350                   and.w d1,(a0)
  01c86: c368 0002              and.w d1,2(a0)
  01c8a: c368 0004              and.w d1,4(a0)
  01c8e: c368 0006              and.w d1,6(a0)
  01c92: 8150                   or.w d0,(a0)
  01c94: d1fc 0000 00a0         adda.l #$000000a0,a0
  01c9a: c351                   and.w d1,(a1)
  01c9c: c369 0002              and.w d1,2(a1)
  01ca0: c369 0004              and.w d1,4(a1)
  01ca4: c369 0006              and.w d1,6(a1)
  01ca8: 8151                   or.w d0,(a1)
  01caa: d3fc 0000 00a0         adda.l #$000000a0,a1
  01cb0: 301d                   move.w (a5)+,d0
  01cb2: 3200                   move.w d0,d1
  01cb4: 4641                   not.w d1
  01cb6: c350                   and.w d1,(a0)
  01cb8: c368 0002              and.w d1,2(a0)
  01cbc: c368 0004              and.w d1,4(a0)
  01cc0: c368 0006              and.w d1,6(a0)
  01cc4: 8150                   or.w d0,(a0)
  01cc6: d1fc 0000 00a0         adda.l #$000000a0,a0
  01ccc: c351                   and.w d1,(a1)
  01cce: c369 0002              and.w d1,2(a1)
  01cd2: c369 0004              and.w d1,4(a1)
  01cd6: c369 0006              and.w d1,6(a1)
  01cda: 8151                   or.w d0,(a1)
  01cdc: d3fc 0000 00a0         adda.l #$000000a0,a1
  01ce2: 301d                   move.w (a5)+,d0
  01ce4: 3200                   move.w d0,d1
  01ce6: 4641                   not.w d1
  01ce8: c350                   and.w d1,(a0)
  01cea: c368 0002              and.w d1,2(a0)
  01cee: c368 0004              and.w d1,4(a0)
  01cf2: c368 0006              and.w d1,6(a0)
  01cf6: 8150                   or.w d0,(a0)
  01cf8: d1fc 0000 00a0         adda.l #$000000a0,a0
  01cfe: c351                   and.w d1,(a1)
  01d00: c369 0002              and.w d1,2(a1)
  01d04: c369 0004              and.w d1,4(a1)
  01d08: c369 0006              and.w d1,6(a1)
  01d0c: 8151                   or.w d0,(a1)
  01d0e: d3fc 0000 00a0         adda.l #$000000a0,a1
  01d14: 301d                   move.w (a5)+,d0
  01d16: 3200                   move.w d0,d1
  01d18: 4641                   not.w d1
  01d1a: c350                   and.w d1,(a0)
  01d1c: c368 0002              and.w d1,2(a0)
  01d20: c368 0004              and.w d1,4(a0)
  01d24: c368 0006              and.w d1,6(a0)
  01d28: 8150                   or.w d0,(a0)
  01d2a: d1fc 0000 00a0         adda.l #$000000a0,a0
  01d30: c351                   and.w d1,(a1)
  01d32: c369 0002              and.w d1,2(a1)
  01d36: c369 0004              and.w d1,4(a1)
  01d3a: c369 0006              and.w d1,6(a1)
  01d3e: 8151                   or.w d0,(a1)
  01d40: d3fc 0000 00a0         adda.l #$000000a0,a1
  01d46: 301d                   move.w (a5)+,d0
  01d48: 3200                   move.w d0,d1
  01d4a: 4641                   not.w d1
  01d4c: c350                   and.w d1,(a0)
  01d4e: c368 0002              and.w d1,2(a0)
  01d52: c368 0004              and.w d1,4(a0)
  01d56: c368 0006              and.w d1,6(a0)
  01d5a: 8150                   or.w d0,(a0)
  01d5c: d1fc 0000 00a0         adda.l #$000000a0,a0
  01d62: c351                   and.w d1,(a1)
  01d64: c369 0002              and.w d1,2(a1)
  01d68: c369 0004              and.w d1,4(a1)
  01d6c: c369 0006              and.w d1,6(a1)
  01d70: 8151                   or.w d0,(a1)
  01d72: d3fc 0000 00a0         adda.l #$000000a0,a1
  01d78: 301d                   move.w (a5)+,d0
  01d7a: 3200                   move.w d0,d1
  01d7c: 4641                   not.w d1
  01d7e: c350                   and.w d1,(a0)
  01d80: c368 0002              and.w d1,2(a0)
  01d84: c368 0004              and.w d1,4(a0)
  01d88: c368 0006              and.w d1,6(a0)
  01d8c: 8150                   or.w d0,(a0)
  01d8e: d1fc 0000 00a0         adda.l #$000000a0,a0
  01d94: c351                   and.w d1,(a1)
  01d96: c369 0002              and.w d1,2(a1)
  01d9a: c369 0004              and.w d1,4(a1)
  01d9e: c369 0006              and.w d1,6(a1)
  01da2: 8151                   or.w d0,(a1)
  01da4: d3fc 0000 00a0         adda.l #$000000a0,a1
  01daa: 301d                   move.w (a5)+,d0
  01dac: 3200                   move.w d0,d1
  01dae: 4641                   not.w d1
  01db0: c350                   and.w d1,(a0)
  01db2: c368 0002              and.w d1,2(a0)
  01db6: c368 0004              and.w d1,4(a0)
  01dba: c368 0006              and.w d1,6(a0)
  01dbe: 8150                   or.w d0,(a0)
  01dc0: d1fc 0000 00a0         adda.l #$000000a0,a0
  01dc6: c351                   and.w d1,(a1)
  01dc8: c369 0002              and.w d1,2(a1)
  01dcc: c369 0004              and.w d1,4(a1)
  01dd0: c369 0006              and.w d1,6(a1)
  01dd4: 8151                   or.w d0,(a1)
  01dd6: d3fc 0000 00a0         adda.l #$000000a0,a1
  01ddc: 301d                   move.w (a5)+,d0
  01dde: 3200                   move.w d0,d1
  01de0: 4641                   not.w d1
  01de2: c350                   and.w d1,(a0)
  01de4: c368 0002              and.w d1,2(a0)
  01de8: c368 0004              and.w d1,4(a0)
  01dec: c368 0006              and.w d1,6(a0)
  01df0: 8150                   or.w d0,(a0)
  01df2: d1fc 0000 00a0         adda.l #$000000a0,a0
  01df8: c351                   and.w d1,(a1)
  01dfa: c369 0002              and.w d1,2(a1)
  01dfe: c369 0004              and.w d1,4(a1)
  01e02: c369 0006              and.w d1,6(a1)
  01e06: 8151                   or.w d0,(a1)
  01e08: d3fc 0000 00a0         adda.l #$000000a0,a1
  01e0e: 301d                   move.w (a5)+,d0
  01e10: 3200                   move.w d0,d1
  01e12: 4641                   not.w d1
  01e14: c350                   and.w d1,(a0)
  01e16: c368 0002              and.w d1,2(a0)
  01e1a: c368 0004              and.w d1,4(a0)
  01e1e: c368 0006              and.w d1,6(a0)
  01e22: 8150                   or.w d0,(a0)
  01e24: d1fc 0000 00a0         adda.l #$000000a0,a0
  01e2a: c351                   and.w d1,(a1)
  01e2c: c369 0002              and.w d1,2(a1)
  01e30: c369 0004              and.w d1,4(a1)
  01e34: c369 0006              and.w d1,6(a1)
  01e38: 8151                   or.w d0,(a1)
  01e3a: d3fc 0000 00a0         adda.l #$000000a0,a1
  01e40: 301d                   move.w (a5)+,d0
  01e42: 3200                   move.w d0,d1
  01e44: 4641                   not.w d1
  01e46: c350                   and.w d1,(a0)
  01e48: c368 0002              and.w d1,2(a0)
  01e4c: c368 0004              and.w d1,4(a0)
  01e50: c368 0006              and.w d1,6(a0)
  01e54: 8150                   or.w d0,(a0)
  01e56: d1fc 0000 00a0         adda.l #$000000a0,a0
  01e5c: c351                   and.w d1,(a1)
  01e5e: c369 0002              and.w d1,2(a1)
  01e62: c369 0004              and.w d1,4(a1)
  01e66: c369 0006              and.w d1,6(a1)
  01e6a: 8151                   or.w d0,(a1)
  01e6c: d3fc 0000 00a0         adda.l #$000000a0,a1
  01e72: 301d                   move.w (a5)+,d0
  01e74: 3200                   move.w d0,d1
  01e76: 4641                   not.w d1
  01e78: c350                   and.w d1,(a0)
  01e7a: c368 0002              and.w d1,2(a0)
  01e7e: c368 0004              and.w d1,4(a0)
  01e82: c368 0006              and.w d1,6(a0)
  01e86: 8150                   or.w d0,(a0)
  01e88: d1fc 0000 00a0         adda.l #$000000a0,a0
  01e8e: c351                   and.w d1,(a1)
  01e90: c369 0002              and.w d1,2(a1)
  01e94: c369 0004              and.w d1,4(a1)
  01e98: c369 0006              and.w d1,6(a1)
  01e9c: 8151                   or.w d0,(a1)
  01e9e: d3fc 0000 00a0         adda.l #$000000a0,a1
  01ea4: 301d                   move.w (a5)+,d0
  01ea6: 3200                   move.w d0,d1
  01ea8: 4641                   not.w d1
  01eaa: c350                   and.w d1,(a0)
  01eac: c368 0002              and.w d1,2(a0)
  01eb0: c368 0004              and.w d1,4(a0)
  01eb4: c368 0006              and.w d1,6(a0)
  01eb8: 8150                   or.w d0,(a0)
  01eba: d1fc 0000 00a0         adda.l #$000000a0,a0
  01ec0: c351                   and.w d1,(a1)
  01ec2: c369 0002              and.w d1,2(a1)
  01ec6: c369 0004              and.w d1,4(a1)
  01eca: c369 0006              and.w d1,6(a1)
  01ece: 8151                   or.w d0,(a1)
  01ed0: d3fc 0000 00a0         adda.l #$000000a0,a1
  01ed6: 301d                   move.w (a5)+,d0
  01ed8: 3200                   move.w d0,d1
  01eda: 4641                   not.w d1
  01edc: c350                   and.w d1,(a0)
  01ede: c368 0002              and.w d1,2(a0)
  01ee2: c368 0004              and.w d1,4(a0)
  01ee6: c368 0006              and.w d1,6(a0)
  01eea: 8150                   or.w d0,(a0)
  01eec: d1fc 0000 00a0         adda.l #$000000a0,a0
  01ef2: c351                   and.w d1,(a1)
  01ef4: c369 0002              and.w d1,2(a1)
  01ef8: c369 0004              and.w d1,4(a1)
  01efc: c369 0006              and.w d1,6(a1)
  01f00: 8151                   or.w d0,(a1)
  01f02: d3fc 0000 00a0         adda.l #$000000a0,a1
  01f08: 301d                   move.w (a5)+,d0
  01f0a: 3200                   move.w d0,d1
  01f0c: 4641                   not.w d1
  01f0e: c350                   and.w d1,(a0)
  01f10: c368 0002              and.w d1,2(a0)
  01f14: c368 0004              and.w d1,4(a0)
  01f18: c368 0006              and.w d1,6(a0)
  01f1c: 8150                   or.w d0,(a0)
  01f1e: d1fc 0000 00a0         adda.l #$000000a0,a0
  01f24: c351                   and.w d1,(a1)
  01f26: c369 0002              and.w d1,2(a1)
  01f2a: c369 0004              and.w d1,4(a1)
  01f2e: c369 0006              and.w d1,6(a1)
  01f32: 8151                   or.w d0,(a1)
  01f34: d3fc 0000 00a0         adda.l #$000000a0,a1
  01f3a: 301d                   move.w (a5)+,d0
  01f3c: 3200                   move.w d0,d1
  01f3e: 4641                   not.w d1
  01f40: c350                   and.w d1,(a0)
  01f42: c368 0002              and.w d1,2(a0)
  01f46: c368 0004              and.w d1,4(a0)
  01f4a: c368 0006              and.w d1,6(a0)
  01f4e: 8150                   or.w d0,(a0)
  01f50: d1fc 0000 00a0         adda.l #$000000a0,a0
  01f56: c351                   and.w d1,(a1)
  01f58: c369 0002              and.w d1,2(a1)
  01f5c: c369 0004              and.w d1,4(a1)
  01f60: c369 0006              and.w d1,6(a1)
  01f64: 8151                   or.w d0,(a1)
  01f66: d3fc 0000 00a0         adda.l #$000000a0,a1
  01f6c: 301d                   move.w (a5)+,d0
  01f6e: 3200                   move.w d0,d1
  01f70: 4641                   not.w d1
  01f72: c350                   and.w d1,(a0)
  01f74: c368 0002              and.w d1,2(a0)
  01f78: c368 0004              and.w d1,4(a0)
  01f7c: c368 0006              and.w d1,6(a0)
  01f80: 8150                   or.w d0,(a0)
  01f82: d1fc 0000 00a0         adda.l #$000000a0,a0
  01f88: c351                   and.w d1,(a1)
  01f8a: c369 0002              and.w d1,2(a1)
  01f8e: c369 0004              and.w d1,4(a1)
  01f92: c369 0006              and.w d1,6(a1)
  01f96: 8151                   or.w d0,(a1)
  01f98: d3fc 0000 00a0         adda.l #$000000a0,a1
  01f9e: 6000 0002              bra.w $01fa2  ; cursrout

cursrout: ; 0x01fa2
  01fa2: 2079 0000 89dc         movea.l ($0089dc).l,a0
  01fa8: 3039 0000 8a48         move.w ($008a48).l,d0
  01fae: c0fc 00a0              mulu.w #$00a0,d0
  01fb2: d1c0                   adda.l d0,a0
  01fb4: 3039 0000 8a46         move.w ($008a46).l,d0
  01fba: e748                   lsl.w #3,d0
  01fbc: d0c0                   adda.w d0,a0
  01fbe: 2f08                   move.l a0,-(sp)
  01fc0: 43f9 0003 9484         lea ($039484).l,a1
  01fc6: 22c8                   move.l a0,(a1)+
  01fc8: 32d0                   move.w (a0),(a1)+
  01fca: d1fc 0000 00a0         adda.l #$000000a0,a0
  01fd0: 32d0                   move.w (a0),(a1)+
  01fd2: d1fc 0000 00a0         adda.l #$000000a0,a0
  01fd8: 32d0                   move.w (a0),(a1)+
  01fda: d1fc 0000 00a0         adda.l #$000000a0,a0
  01fe0: 32d0                   move.w (a0),(a1)+
  01fe2: d1fc 0000 00a0         adda.l #$000000a0,a0
  01fe8: 32d0                   move.w (a0),(a1)+
  01fea: d1fc 0000 00a0         adda.l #$000000a0,a0
  01ff0: 32d0                   move.w (a0),(a1)+
  01ff2: d1fc 0000 00a0         adda.l #$000000a0,a0
  01ff8: 32d0                   move.w (a0),(a1)+
  01ffa: d1fc 0000 00a0         adda.l #$000000a0,a0
  02000: 32d0                   move.w (a0),(a1)+
  02002: d1fc 0000 00a0         adda.l #$000000a0,a0
  02008: 32d0                   move.w (a0),(a1)+
  0200a: d1fc 0000 00a0         adda.l #$000000a0,a0
  02010: 32d0                   move.w (a0),(a1)+
  02012: d1fc 0000 00a0         adda.l #$000000a0,a0
  02018: 32d0                   move.w (a0),(a1)+
  0201a: d1fc 0000 00a0         adda.l #$000000a0,a0
  02020: 32d0                   move.w (a0),(a1)+
  02022: d1fc 0000 00a0         adda.l #$000000a0,a0
  02028: 32d0                   move.w (a0),(a1)+
  0202a: d1fc 0000 00a0         adda.l #$000000a0,a0
  02030: 32d0                   move.w (a0),(a1)+
  02032: d1fc 0000 00a0         adda.l #$000000a0,a0
  02038: 32d0                   move.w (a0),(a1)+
  0203a: d1fc 0000 00a0         adda.l #$000000a0,a0
  02040: 32d0                   move.w (a0),(a1)+
  02042: d1fc 0000 00a0         adda.l #$000000a0,a0
  02048: 205f                   movea.l (sp)+,a0
  0204a: 0479 0001 0000 8a22    subi.w #$1,($008a22).l
  02052: 0c79 0000 0000 8a22    cmpi.w #$0,($008a22).l
  0205a: 6608                   bne.s $02064
  0205c: 33fc 0008 0000 8a22    move.w #$0008,($008a22).l
  02064: 0c79 0004 0000 8a22    cmpi.w #$4,($008a22).l
  0206c: 6d00 01c8              blt.w $02236  ; disrts
  02070: 43f9 0000 b4b2         lea ($00b4b2).l,a1
  02076: 3019                   move.w (a1)+,d0
  02078: 3200                   move.w d0,d1
  0207a: 4641                   not.w d1
  0207c: c350                   and.w d1,(a0)
  0207e: c368 0002              and.w d1,2(a0)
  02082: c368 0004              and.w d1,4(a0)
  02086: c368 0006              and.w d1,6(a0)
  0208a: 8150                   or.w d0,(a0)
  0208c: d1fc 0000 00a0         adda.l #$000000a0,a0
  02092: 3019                   move.w (a1)+,d0
  02094: 3200                   move.w d0,d1
  02096: 4641                   not.w d1
  02098: c350                   and.w d1,(a0)
  0209a: c368 0002              and.w d1,2(a0)
  0209e: c368 0004              and.w d1,4(a0)
  020a2: c368 0006              and.w d1,6(a0)
  020a6: 8150                   or.w d0,(a0)
  020a8: d1fc 0000 00a0         adda.l #$000000a0,a0
  020ae: 3019                   move.w (a1)+,d0
  020b0: 3200                   move.w d0,d1
  020b2: 4641                   not.w d1
  020b4: c350                   and.w d1,(a0)
  020b6: c368 0002              and.w d1,2(a0)
  020ba: c368 0004              and.w d1,4(a0)
  020be: c368 0006              and.w d1,6(a0)
  020c2: 8150                   or.w d0,(a0)
  020c4: d1fc 0000 00a0         adda.l #$000000a0,a0
  020ca: 3019                   move.w (a1)+,d0
  020cc: 3200                   move.w d0,d1
  020ce: 4641                   not.w d1
  020d0: c350                   and.w d1,(a0)
  020d2: c368 0002              and.w d1,2(a0)
  020d6: c368 0004              and.w d1,4(a0)
  020da: c368 0006              and.w d1,6(a0)
  020de: 8150                   or.w d0,(a0)
  020e0: d1fc 0000 00a0         adda.l #$000000a0,a0
  020e6: 3019                   move.w (a1)+,d0
  020e8: 3200                   move.w d0,d1
  020ea: 4641                   not.w d1
  020ec: c350                   and.w d1,(a0)
  020ee: c368 0002              and.w d1,2(a0)
  020f2: c368 0004              and.w d1,4(a0)
  020f6: c368 0006              and.w d1,6(a0)
  020fa: 8150                   or.w d0,(a0)
  020fc: d1fc 0000 00a0         adda.l #$000000a0,a0
  02102: 3019                   move.w (a1)+,d0
  02104: 3200                   move.w d0,d1
  02106: 4641                   not.w d1
  02108: c350                   and.w d1,(a0)
  0210a: c368 0002              and.w d1,2(a0)
  0210e: c368 0004              and.w d1,4(a0)
  02112: c368 0006              and.w d1,6(a0)
  02116: 8150                   or.w d0,(a0)
  02118: d1fc 0000 00a0         adda.l #$000000a0,a0
  0211e: 3019                   move.w (a1)+,d0
  02120: 3200                   move.w d0,d1
  02122: 4641                   not.w d1
  02124: c350                   and.w d1,(a0)
  02126: c368 0002              and.w d1,2(a0)
  0212a: c368 0004              and.w d1,4(a0)
  0212e: c368 0006              and.w d1,6(a0)
  02132: 8150                   or.w d0,(a0)
  02134: d1fc 0000 00a0         adda.l #$000000a0,a0
  0213a: 3019                   move.w (a1)+,d0
  0213c: 3200                   move.w d0,d1
  0213e: 4641                   not.w d1
  02140: c350                   and.w d1,(a0)
  02142: c368 0002              and.w d1,2(a0)
  02146: c368 0004              and.w d1,4(a0)
  0214a: c368 0006              and.w d1,6(a0)
  0214e: 8150                   or.w d0,(a0)
  02150: d1fc 0000 00a0         adda.l #$000000a0,a0
  02156: 3019                   move.w (a1)+,d0
  02158: 3200                   move.w d0,d1
  0215a: 4641                   not.w d1
  0215c: c350                   and.w d1,(a0)
  0215e: c368 0002              and.w d1,2(a0)
  02162: c368 0004              and.w d1,4(a0)
  02166: c368 0006              and.w d1,6(a0)
  0216a: 8150                   or.w d0,(a0)
  0216c: d1fc 0000 00a0         adda.l #$000000a0,a0
  02172: 3019                   move.w (a1)+,d0
  02174: 3200                   move.w d0,d1
  02176: 4641                   not.w d1
  02178: c350                   and.w d1,(a0)
  0217a: c368 0002              and.w d1,2(a0)
  0217e: c368 0004              and.w d1,4(a0)
  02182: c368 0006              and.w d1,6(a0)
  02186: 8150                   or.w d0,(a0)
  02188: d1fc 0000 00a0         adda.l #$000000a0,a0
  0218e: 3019                   move.w (a1)+,d0
  02190: 3200                   move.w d0,d1
  02192: 4641                   not.w d1
  02194: c350                   and.w d1,(a0)
  02196: c368 0002              and.w d1,2(a0)
  0219a: c368 0004              and.w d1,4(a0)
  0219e: c368 0006              and.w d1,6(a0)
  021a2: 8150                   or.w d0,(a0)
  021a4: d1fc 0000 00a0         adda.l #$000000a0,a0
  021aa: 3019                   move.w (a1)+,d0
  021ac: 3200                   move.w d0,d1
  021ae: 4641                   not.w d1
  021b0: c350                   and.w d1,(a0)
  021b2: c368 0002              and.w d1,2(a0)
  021b6: c368 0004              and.w d1,4(a0)
  021ba: c368 0006              and.w d1,6(a0)
  021be: 8150                   or.w d0,(a0)
  021c0: d1fc 0000 00a0         adda.l #$000000a0,a0
  021c6: 3019                   move.w (a1)+,d0
  021c8: 3200                   move.w d0,d1
  021ca: 4641                   not.w d1
  021cc: c350                   and.w d1,(a0)
  021ce: c368 0002              and.w d1,2(a0)
  021d2: c368 0004              and.w d1,4(a0)
  021d6: c368 0006              and.w d1,6(a0)
  021da: 8150                   or.w d0,(a0)
  021dc: d1fc 0000 00a0         adda.l #$000000a0,a0
  021e2: 3019                   move.w (a1)+,d0
  021e4: 3200                   move.w d0,d1
  021e6: 4641                   not.w d1
  021e8: c350                   and.w d1,(a0)
  021ea: c368 0002              and.w d1,2(a0)
  021ee: c368 0004              and.w d1,4(a0)
  021f2: c368 0006              and.w d1,6(a0)
  021f6: 8150                   or.w d0,(a0)
  021f8: d1fc 0000 00a0         adda.l #$000000a0,a0
  021fe: 3019                   move.w (a1)+,d0
  02200: 3200                   move.w d0,d1
  02202: 4641                   not.w d1
  02204: c350                   and.w d1,(a0)
  02206: c368 0002              and.w d1,2(a0)
  0220a: c368 0004              and.w d1,4(a0)
  0220e: c368 0006              and.w d1,6(a0)
  02212: 8150                   or.w d0,(a0)
  02214: d1fc 0000 00a0         adda.l #$000000a0,a0
  0221a: 3019                   move.w (a1)+,d0
  0221c: 3200                   move.w d0,d1
  0221e: 4641                   not.w d1
  02220: c350                   and.w d1,(a0)
  02222: c368 0002              and.w d1,2(a0)
  02226: c368 0004              and.w d1,4(a0)
  0222a: c368 0006              and.w d1,6(a0)
  0222e: 8150                   or.w d0,(a0)
  02230: d1fc 0000 00a0         adda.l #$000000a0,a0

disrts: ; 0x02236
  02236: 4e75                   rts

stars: ; 0x02238
  02238: 2a79 0000 8a28         movea.l ($008a28).l,a5
  0223e: 0c6d ffff 01a8         cmpi.w #$ffff,424(a5)
  02244: 6606                   bne.s $0224c
  02246: 4bf9 0000 8a4a         lea ($008a4a).l,a5
  0224c: 548d                   addq.l #2,a5
  0224e: 23cd 0000 8a28         move.l a5,($008a28).l
  02254: 558d                   subq.l #2,a5
  02256: 2879 0000 8a2c         movea.l ($008a2c).l,a4
  0225c: 0c6c ffff 011a         cmpi.w #$ffff,282(a4)
  02262: 6606                   bne.s $0226a
  02264: 49f9 0000 8d70         lea ($008d70).l,a4
  0226a: 588c                   addq.l #4,a4
  0226c: 23cc 0000 8a2c         move.l a4,($008a2c).l
  02272: 598c                   subq.l #4,a4
  02274: 5279 0000 3986         addq.w #1,($003986).l
  0227a: 0c79 07d0 0000 3986    cmpi.w #$7d0,($003986).l
  02282: 661c                   bne.s $022a0  ; star2
  02284: 4279 0000 3986         clr.w ($003986).l
  0228a: 5279 0000 3984         addq.w #1,($003984).l
  02290: 0c79 0008 0000 3984    cmpi.w #$8,($003984).l
  02298: 6606                   bne.s $022a0  ; star2
  0229a: 4279 0000 3984         clr.w ($003984).l

star2: ; 0x022a0
  022a0: 4280                   clr.l d0
  022a2: 3039 0000 3984         move.w ($003984).l,d0
  022a8: e388                   lsl.l #1,d0
  022aa: 41f9 0000 89a6         lea ($0089a6).l,a0
  022b0: d1c0                   adda.l d0,a0
  022b2: 33d0 0000 894e         move.w (a0),($00894e).l
  022b8: 6100 056e              bsr.w $02828  ; animat
  022bc: 43f9 0003 8084         lea ($038084).l,a1
  022c2: 3010                   move.w (a0),d0
  022c4: 4840                   swap d0
  022c6: 3028 0008              move.w 8(a0),d0
  022ca: 3215                   move.w (a5),d1
  022cc: 0281 0000 001f         andi.l #$1f,d1
  022d2: e2b8                   ror.l d1,d0
  022d4: 3340 0008              move.w d0,8(a1)
  022d8: 4840                   swap d0
  022da: 3280                   move.w d0,(a1)
  022dc: d1fc 0000 00a0         adda.l #$000000a0,a0
  022e2: d3fc 0000 00a0         adda.l #$000000a0,a1
  022e8: 3010                   move.w (a0),d0
  022ea: 4840                   swap d0
  022ec: 3028 0008              move.w 8(a0),d0
  022f0: 3215                   move.w (a5),d1
  022f2: 0281 0000 001f         andi.l #$1f,d1
  022f8: e2b8                   ror.l d1,d0
  022fa: 3340 0008              move.w d0,8(a1)
  022fe: 4840                   swap d0
  02300: 3280                   move.w d0,(a1)
  02302: d1fc 0000 00a0         adda.l #$000000a0,a0
  02308: d3fc 0000 00a0         adda.l #$000000a0,a1
  0230e: 3010                   move.w (a0),d0
  02310: 4840                   swap d0
  02312: 3028 0008              move.w 8(a0),d0
  02316: 3215                   move.w (a5),d1
  02318: 0281 0000 001f         andi.l #$1f,d1
  0231e: e2b8                   ror.l d1,d0
  02320: 3340 0008              move.w d0,8(a1)
  02324: 4840                   swap d0
  02326: 3280                   move.w d0,(a1)
  02328: d1fc 0000 00a0         adda.l #$000000a0,a0
  0232e: d3fc 0000 00a0         adda.l #$000000a0,a1
  02334: 3010                   move.w (a0),d0
  02336: 4840                   swap d0
  02338: 3028 0008              move.w 8(a0),d0
  0233c: 3215                   move.w (a5),d1
  0233e: 0281 0000 001f         andi.l #$1f,d1
  02344: e2b8                   ror.l d1,d0
  02346: 3340 0008              move.w d0,8(a1)
  0234a: 4840                   swap d0
  0234c: 3280                   move.w d0,(a1)
  0234e: d1fc 0000 00a0         adda.l #$000000a0,a0
  02354: d3fc 0000 00a0         adda.l #$000000a0,a1
  0235a: 3010                   move.w (a0),d0
  0235c: 4840                   swap d0
  0235e: 3028 0008              move.w 8(a0),d0
  02362: 3215                   move.w (a5),d1
  02364: 0281 0000 001f         andi.l #$1f,d1
  0236a: e2b8                   ror.l d1,d0
  0236c: 3340 0008              move.w d0,8(a1)
  02370: 4840                   swap d0
  02372: 3280                   move.w d0,(a1)
  02374: d1fc 0000 00a0         adda.l #$000000a0,a0
  0237a: d3fc 0000 00a0         adda.l #$000000a0,a1
  02380: 3010                   move.w (a0),d0
  02382: 4840                   swap d0
  02384: 3028 0008              move.w 8(a0),d0
  02388: 3215                   move.w (a5),d1
  0238a: 0281 0000 001f         andi.l #$1f,d1
  02390: e2b8                   ror.l d1,d0
  02392: 3340 0008              move.w d0,8(a1)
  02396: 4840                   swap d0
  02398: 3280                   move.w d0,(a1)
  0239a: d1fc 0000 00a0         adda.l #$000000a0,a0
  023a0: d3fc 0000 00a0         adda.l #$000000a0,a1
  023a6: 3010                   move.w (a0),d0
  023a8: 4840                   swap d0
  023aa: 3028 0008              move.w 8(a0),d0
  023ae: 3215                   move.w (a5),d1
  023b0: 0281 0000 001f         andi.l #$1f,d1
  023b6: e2b8                   ror.l d1,d0
  023b8: 3340 0008              move.w d0,8(a1)
  023bc: 4840                   swap d0
  023be: 3280                   move.w d0,(a1)
  023c0: d1fc 0000 00a0         adda.l #$000000a0,a0
  023c6: d3fc 0000 00a0         adda.l #$000000a0,a1
  023cc: 3010                   move.w (a0),d0
  023ce: 4840                   swap d0
  023d0: 3028 0008              move.w 8(a0),d0
  023d4: 3215                   move.w (a5),d1
  023d6: 0281 0000 001f         andi.l #$1f,d1
  023dc: e2b8                   ror.l d1,d0
  023de: 3340 0008              move.w d0,8(a1)
  023e2: 4840                   swap d0
  023e4: 3280                   move.w d0,(a1)
  023e6: d1fc 0000 00a0         adda.l #$000000a0,a0
  023ec: d3fc 0000 00a0         adda.l #$000000a0,a1
  023f2: 3010                   move.w (a0),d0
  023f4: 4840                   swap d0
  023f6: 3028 0008              move.w 8(a0),d0
  023fa: 3215                   move.w (a5),d1
  023fc: 0281 0000 001f         andi.l #$1f,d1
  02402: e2b8                   ror.l d1,d0
  02404: 3340 0008              move.w d0,8(a1)
  02408: 4840                   swap d0
  0240a: 3280                   move.w d0,(a1)
  0240c: d1fc 0000 00a0         adda.l #$000000a0,a0
  02412: d3fc 0000 00a0         adda.l #$000000a0,a1
  02418: 3010                   move.w (a0),d0
  0241a: 4840                   swap d0
  0241c: 3028 0008              move.w 8(a0),d0
  02420: 3215                   move.w (a5),d1
  02422: 0281 0000 001f         andi.l #$1f,d1
  02428: e2b8                   ror.l d1,d0
  0242a: 3340 0008              move.w d0,8(a1)
  0242e: 4840                   swap d0
  02430: 3280                   move.w d0,(a1)
  02432: d1fc 0000 00a0         adda.l #$000000a0,a0
  02438: d3fc 0000 00a0         adda.l #$000000a0,a1
  0243e: 3010                   move.w (a0),d0
  02440: 4840                   swap d0
  02442: 3028 0008              move.w 8(a0),d0
  02446: 3215                   move.w (a5),d1
  02448: 0281 0000 001f         andi.l #$1f,d1
  0244e: e2b8                   ror.l d1,d0
  02450: 3340 0008              move.w d0,8(a1)
  02454: 4840                   swap d0
  02456: 3280                   move.w d0,(a1)
  02458: d1fc 0000 00a0         adda.l #$000000a0,a0
  0245e: d3fc 0000 00a0         adda.l #$000000a0,a1
  02464: 3010                   move.w (a0),d0
  02466: 4840                   swap d0
  02468: 3028 0008              move.w 8(a0),d0
  0246c: 3215                   move.w (a5),d1
  0246e: 0281 0000 001f         andi.l #$1f,d1
  02474: e2b8                   ror.l d1,d0
  02476: 3340 0008              move.w d0,8(a1)
  0247a: 4840                   swap d0
  0247c: 3280                   move.w d0,(a1)
  0247e: d1fc 0000 00a0         adda.l #$000000a0,a0
  02484: d3fc 0000 00a0         adda.l #$000000a0,a1
  0248a: 3010                   move.w (a0),d0
  0248c: 4840                   swap d0
  0248e: 3028 0008              move.w 8(a0),d0
  02492: 3215                   move.w (a5),d1
  02494: 0281 0000 001f         andi.l #$1f,d1
  0249a: e2b8                   ror.l d1,d0
  0249c: 3340 0008              move.w d0,8(a1)
  024a0: 4840                   swap d0
  024a2: 3280                   move.w d0,(a1)
  024a4: d1fc 0000 00a0         adda.l #$000000a0,a0
  024aa: d3fc 0000 00a0         adda.l #$000000a0,a1
  024b0: 3010                   move.w (a0),d0
  024b2: 4840                   swap d0
  024b4: 3028 0008              move.w 8(a0),d0
  024b8: 3215                   move.w (a5),d1
  024ba: 0281 0000 001f         andi.l #$1f,d1
  024c0: e2b8                   ror.l d1,d0
  024c2: 3340 0008              move.w d0,8(a1)
  024c6: 4840                   swap d0
  024c8: 3280                   move.w d0,(a1)
  024ca: d1fc 0000 00a0         adda.l #$000000a0,a0
  024d0: d3fc 0000 00a0         adda.l #$000000a0,a1
  024d6: 3010                   move.w (a0),d0
  024d8: 4840                   swap d0
  024da: 3028 0008              move.w 8(a0),d0
  024de: 3215                   move.w (a5),d1
  024e0: 0281 0000 001f         andi.l #$1f,d1
  024e6: e2b8                   ror.l d1,d0
  024e8: 3340 0008              move.w d0,8(a1)
  024ec: 4840                   swap d0
  024ee: 3280                   move.w d0,(a1)
  024f0: d1fc 0000 00a0         adda.l #$000000a0,a0
  024f6: d3fc 0000 00a0         adda.l #$000000a0,a1
  024fc: 3010                   move.w (a0),d0
  024fe: 4840                   swap d0
  02500: 3028 0008              move.w 8(a0),d0
  02504: 3215                   move.w (a5),d1
  02506: 0281 0000 001f         andi.l #$1f,d1
  0250c: e2b8                   ror.l d1,d0
  0250e: 3340 0008              move.w d0,8(a1)
  02512: 4840                   swap d0
  02514: 3280                   move.w d0,(a1)
  02516: d1fc 0000 00a0         adda.l #$000000a0,a0
  0251c: d3fc 0000 00a0         adda.l #$000000a0,a1
  02522: 3010                   move.w (a0),d0
  02524: 4840                   swap d0
  02526: 3028 0008              move.w 8(a0),d0
  0252a: 3215                   move.w (a5),d1
  0252c: 0281 0000 001f         andi.l #$1f,d1
  02532: e2b8                   ror.l d1,d0
  02534: 3340 0008              move.w d0,8(a1)
  02538: 4840                   swap d0
  0253a: 3280                   move.w d0,(a1)
  0253c: d1fc 0000 00a0         adda.l #$000000a0,a0
  02542: d3fc 0000 00a0         adda.l #$000000a0,a1
  02548: 3010                   move.w (a0),d0
  0254a: 4840                   swap d0
  0254c: 3028 0008              move.w 8(a0),d0
  02550: 3215                   move.w (a5),d1
  02552: 0281 0000 001f         andi.l #$1f,d1
  02558: e2b8                   ror.l d1,d0
  0255a: 3340 0008              move.w d0,8(a1)
  0255e: 4840                   swap d0
  02560: 3280                   move.w d0,(a1)
  02562: d1fc 0000 00a0         adda.l #$000000a0,a0
  02568: d3fc 0000 00a0         adda.l #$000000a0,a1
  0256e: 3010                   move.w (a0),d0
  02570: 4840                   swap d0
  02572: 3028 0008              move.w 8(a0),d0
  02576: 3215                   move.w (a5),d1
  02578: 0281 0000 001f         andi.l #$1f,d1
  0257e: e2b8                   ror.l d1,d0
  02580: 3340 0008              move.w d0,8(a1)
  02584: 4840                   swap d0
  02586: 3280                   move.w d0,(a1)
  02588: d1fc 0000 00a0         adda.l #$000000a0,a0
  0258e: d3fc 0000 00a0         adda.l #$000000a0,a1
  02594: 3010                   move.w (a0),d0
  02596: 4840                   swap d0
  02598: 3028 0008              move.w 8(a0),d0
  0259c: 3215                   move.w (a5),d1
  0259e: 0281 0000 001f         andi.l #$1f,d1
  025a4: e2b8                   ror.l d1,d0
  025a6: 3340 0008              move.w d0,8(a1)
  025aa: 4840                   swap d0
  025ac: 3280                   move.w d0,(a1)
  025ae: d1fc 0000 00a0         adda.l #$000000a0,a0
  025b4: d3fc 0000 00a0         adda.l #$000000a0,a1
  025ba: 3010                   move.w (a0),d0
  025bc: 4840                   swap d0
  025be: 3028 0008              move.w 8(a0),d0
  025c2: 3215                   move.w (a5),d1
  025c4: 0281 0000 001f         andi.l #$1f,d1
  025ca: e2b8                   ror.l d1,d0
  025cc: 3340 0008              move.w d0,8(a1)
  025d0: 4840                   swap d0
  025d2: 3280                   move.w d0,(a1)
  025d4: d1fc 0000 00a0         adda.l #$000000a0,a0
  025da: d3fc 0000 00a0         adda.l #$000000a0,a1
  025e0: 3010                   move.w (a0),d0
  025e2: 4840                   swap d0
  025e4: 3028 0008              move.w 8(a0),d0
  025e8: 3215                   move.w (a5),d1
  025ea: 0281 0000 001f         andi.l #$1f,d1
  025f0: e2b8                   ror.l d1,d0
  025f2: 3340 0008              move.w d0,8(a1)
  025f6: 4840                   swap d0
  025f8: 3280                   move.w d0,(a1)
  025fa: d1fc 0000 00a0         adda.l #$000000a0,a0
  02600: d3fc 0000 00a0         adda.l #$000000a0,a1
  02606: 3010                   move.w (a0),d0
  02608: 4840                   swap d0
  0260a: 3028 0008              move.w 8(a0),d0
  0260e: 3215                   move.w (a5),d1
  02610: 0281 0000 001f         andi.l #$1f,d1
  02616: e2b8                   ror.l d1,d0
  02618: 3340 0008              move.w d0,8(a1)
  0261c: 4840                   swap d0
  0261e: 3280                   move.w d0,(a1)
  02620: d1fc 0000 00a0         adda.l #$000000a0,a0
  02626: d3fc 0000 00a0         adda.l #$000000a0,a1
  0262c: 3010                   move.w (a0),d0
  0262e: 4840                   swap d0
  02630: 3028 0008              move.w 8(a0),d0
  02634: 3215                   move.w (a5),d1
  02636: 0281 0000 001f         andi.l #$1f,d1
  0263c: e2b8                   ror.l d1,d0
  0263e: 3340 0008              move.w d0,8(a1)
  02642: 4840                   swap d0
  02644: 3280                   move.w d0,(a1)
  02646: d1fc 0000 00a0         adda.l #$000000a0,a0
  0264c: d3fc 0000 00a0         adda.l #$000000a0,a1
  02652: 3010                   move.w (a0),d0
  02654: 4840                   swap d0
  02656: 3028 0008              move.w 8(a0),d0
  0265a: 3215                   move.w (a5),d1
  0265c: 0281 0000 001f         andi.l #$1f,d1
  02662: e2b8                   ror.l d1,d0
  02664: 3340 0008              move.w d0,8(a1)
  02668: 4840                   swap d0
  0266a: 3280                   move.w d0,(a1)
  0266c: d1fc 0000 00a0         adda.l #$000000a0,a0
  02672: d3fc 0000 00a0         adda.l #$000000a0,a1
  02678: 3010                   move.w (a0),d0
  0267a: 4840                   swap d0
  0267c: 3028 0008              move.w 8(a0),d0
  02680: 3215                   move.w (a5),d1
  02682: 0281 0000 001f         andi.l #$1f,d1
  02688: e2b8                   ror.l d1,d0
  0268a: 3340 0008              move.w d0,8(a1)
  0268e: 4840                   swap d0
  02690: 3280                   move.w d0,(a1)
  02692: d1fc 0000 00a0         adda.l #$000000a0,a0
  02698: d3fc 0000 00a0         adda.l #$000000a0,a1
  0269e: 3010                   move.w (a0),d0
  026a0: 4840                   swap d0
  026a2: 3028 0008              move.w 8(a0),d0
  026a6: 3215                   move.w (a5),d1
  026a8: 0281 0000 001f         andi.l #$1f,d1
  026ae: e2b8                   ror.l d1,d0
  026b0: 3340 0008              move.w d0,8(a1)
  026b4: 4840                   swap d0
  026b6: 3280                   move.w d0,(a1)
  026b8: d1fc 0000 00a0         adda.l #$000000a0,a0
  026be: d3fc 0000 00a0         adda.l #$000000a0,a1
  026c4: 3010                   move.w (a0),d0
  026c6: 4840                   swap d0
  026c8: 3028 0008              move.w 8(a0),d0
  026cc: 3215                   move.w (a5),d1
  026ce: 0281 0000 001f         andi.l #$1f,d1
  026d4: e2b8                   ror.l d1,d0
  026d6: 3340 0008              move.w d0,8(a1)
  026da: 4840                   swap d0
  026dc: 3280                   move.w d0,(a1)
  026de: d1fc 0000 00a0         adda.l #$000000a0,a0
  026e4: d3fc 0000 00a0         adda.l #$000000a0,a1
  026ea: 3010                   move.w (a0),d0
  026ec: 4840                   swap d0
  026ee: 3028 0008              move.w 8(a0),d0
  026f2: 3215                   move.w (a5),d1
  026f4: 0281 0000 001f         andi.l #$1f,d1
  026fa: e2b8                   ror.l d1,d0
  026fc: 3340 0008              move.w d0,8(a1)
  02700: 4840                   swap d0
  02702: 3280                   move.w d0,(a1)
  02704: d1fc 0000 00a0         adda.l #$000000a0,a0
  0270a: d3fc 0000 00a0         adda.l #$000000a0,a1
  02710: 3010                   move.w (a0),d0
  02712: 4840                   swap d0
  02714: 3028 0008              move.w 8(a0),d0
  02718: 3215                   move.w (a5),d1
  0271a: 0281 0000 001f         andi.l #$1f,d1
  02720: e2b8                   ror.l d1,d0
  02722: 3340 0008              move.w d0,8(a1)
  02726: 4840                   swap d0
  02728: 3280                   move.w d0,(a1)
  0272a: d1fc 0000 00a0         adda.l #$000000a0,a0
  02730: d3fc 0000 00a0         adda.l #$000000a0,a1
  02736: 3010                   move.w (a0),d0
  02738: 4840                   swap d0
  0273a: 3028 0008              move.w 8(a0),d0
  0273e: 3215                   move.w (a5),d1
  02740: 0281 0000 001f         andi.l #$1f,d1
  02746: e2b8                   ror.l d1,d0
  02748: 3340 0008              move.w d0,8(a1)
  0274c: 4840                   swap d0
  0274e: 3280                   move.w d0,(a1)
  02750: d1fc 0000 00a0         adda.l #$000000a0,a0
  02756: d3fc 0000 00a0         adda.l #$000000a0,a1
  0275c: 3010                   move.w (a0),d0
  0275e: 4840                   swap d0
  02760: 3028 0008              move.w 8(a0),d0
  02764: 3215                   move.w (a5),d1
  02766: 0281 0000 001f         andi.l #$1f,d1
  0276c: e2b8                   ror.l d1,d0
  0276e: 3340 0008              move.w d0,8(a1)
  02772: 4840                   swap d0
  02774: 3280                   move.w d0,(a1)
  02776: d1fc 0000 00a0         adda.l #$000000a0,a0
  0277c: d3fc 0000 00a0         adda.l #$000000a0,a1
  02782: 3214                   move.w (a4),d1
  02784: 0281 0000 001f         andi.l #$1f,d1
  0278a: c2fc 00a0              mulu.w #$00a0,d1
  0278e: 41f9 0003 8084         lea ($038084).l,a0
  02794: 3e3c 001f              move.w #$001f,d7

star.1: ; 0x02798
  02798: 3c10                   move.w (a0),d6
  0279a: 3a28 0008              move.w 8(a0),d5
  0279e: d1fc 0000 00a0         adda.l #$000000a0,a0
  027a4: 2015                   move.l (a5),d0
  027a6: 0280 0000 001f         andi.l #$1f,d0
  027ac: 2279 0000 89e0         movea.l ($0089e0).l,a1
  027b2: d3c1                   adda.l d1,a1
  027b4: 5889                   addq.l #4,a1
  027b6: 303c 0005              move.w #$0005,d0

star.2: ; 0x027ba
  027ba: 3286                   move.w d6,(a1)
  027bc: 3345 0008              move.w d5,8(a1)
  027c0: 3346 0010              move.w d6,16(a1)
  027c4: 3345 0018              move.w d5,24(a1)
  027c8: 3346 0020              move.w d6,32(a1)
  027cc: 3345 0028              move.w d5,40(a1)
  027d0: 3346 0030              move.w d6,48(a1)
  027d4: 3345 0038              move.w d5,56(a1)
  027d8: 3346 0040              move.w d6,64(a1)
  027dc: 3345 0048              move.w d5,72(a1)
  027e0: 3346 0050              move.w d6,80(a1)
  027e4: 3345 0058              move.w d5,88(a1)
  027e8: 3346 0060              move.w d6,96(a1)
  027ec: 3345 0068              move.w d5,104(a1)
  027f0: 3346 0070              move.w d6,112(a1)
  027f4: 3345 0078              move.w d5,120(a1)
  027f8: 3346 0080              move.w d6,128(a1)
  027fc: 3345 0088              move.w d5,136(a1)
  02800: 3346 0090              move.w d6,144(a1)
  02804: 3345 0098              move.w d5,152(a1)
  02808: d3fc 0000 1400         adda.l #$00001400,a1
  0280e: 51c8 ffaa              dbf d0,$027ba
  02812: 0681 0000 00a0         addi.l #$a0,d1
  02818: b2bc 0000 1400         cmp.l #$00001400,d1
  0281e: 6602                   bne.s $02822  ; star.3
  02820: 4281                   clr.l d1

star.3: ; 0x02822
  02822: 51cf ff74              dbf d7,$02798
  02826: 4e75                   rts

animat: ; 0x02828
  02828: 0c79 0000 0000 8a3c    cmpi.w #$0,($008a3c).l
  02830: 6716                   beq.s $02848  ; newframe
  02832: 5279 0000 8a3c         addq.w #1,($008a3c).l
  02838: 0279 0007 0000 8a3c    andi.w #$7,($008a3c).l
  02840: 2079 0000 8a38         movea.l ($008a38).l,a0
  02846: 4e75                   rts

newframe: ; 0x02848
  02848: 5279 0000 8a3c         addq.w #1,($008a3c).l
  0284e: 3039 0000 8a40         move.w ($008a40).l,d0
  02854: d079 0000 8a3e         add.w ($008a3e).l,d0
  0285a: b07c 0007              cmp.w #$0007,d0
  0285e: 661c                   bne.s $0287c
  02860: 33fc ffff 0000 8a3e    move.w #$ffff,($008a3e).l
  02868: 0c79 0007 0000 3984    cmpi.w #$7,($003984).l
  02870: 660a                   bne.s $0287c
  02872: 33fc 0000 0000 8a40    move.w #$0000,($008a40).l
  0287a: 4280                   clr.l d0
  0287c: b07c 0000              cmp.w #$0000,d0
  02880: 6608                   bne.s $0288a
  02882: 33fc 0001 0000 8a3e    move.w #$0001,($008a3e).l
  0288a: 41f9 0001 9620         lea ($019620).l,a0
  02890: 4286                   clr.l d6
  02892: 3c39 0000 3984         move.w ($003984).l,d6
  02898: 2a06                   move.l d6,d5
  0289a: 0286 0000 0004         andi.l #$4,d6
  028a0: ccfc 0500              mulu.w #$0500,d6
  028a4: d1c6                   adda.l d6,a0
  028a6: 0285 0000 0003         andi.l #$3,d5
  028ac: e38d                   lsl.l #1,d5
  028ae: d1c5                   adda.l d5,a0
  028b0: 33c0 0000 8a40         move.w d0,($008a40).l
  028b6: e988                   lsl.l #4,d0
  028b8: d1c0                   adda.l d0,a0
  028ba: 23c8 0000 8a38         move.l a0,($008a38).l
  028c0: 4e75                   rts

scroller: ; 0x028c2
  028c2: 3c3c 0020              move.w #$0020,d6
  028c6: 2079 0000 89e0         movea.l ($0089e0).l,a0
  028cc: d1fc 0000 8020         adda.l #$00008020,a0
  028d2: 2a06                   move.l d6,d5
  028d4: cafc 00a0              mulu.w #$00a0,d5
  028d8: d1c5                   adda.l d5,a0
  028da: 5448                   addq.w #2,a0
  028dc: 30e8 0008              move.w 8(a0),(a0)+
  028e0: 20e8 0008              move.l 8(a0),(a0)+
  028e4: 5448                   addq.w #2,a0
  028e6: 30e8 0008              move.w 8(a0),(a0)+
  028ea: 20e8 0008              move.l 8(a0),(a0)+
  028ee: 5448                   addq.w #2,a0
  028f0: 30e8 0008              move.w 8(a0),(a0)+
  028f4: 20e8 0008              move.l 8(a0),(a0)+
  028f8: 5448                   addq.w #2,a0
  028fa: 30e8 0008              move.w 8(a0),(a0)+
  028fe: 20e8 0008              move.l 8(a0),(a0)+
  02902: 5448                   addq.w #2,a0
  02904: 30e8 0008              move.w 8(a0),(a0)+
  02908: 20e8 0008              move.l 8(a0),(a0)+
  0290c: 5448                   addq.w #2,a0
  0290e: 30e8 0008              move.w 8(a0),(a0)+
  02912: 20e8 0008              move.l 8(a0),(a0)+
  02916: 5448                   addq.w #2,a0
  02918: 30e8 0008              move.w 8(a0),(a0)+
  0291c: 20e8 0008              move.l 8(a0),(a0)+
  02920: 5448                   addq.w #2,a0
  02922: 30e8 0008              move.w 8(a0),(a0)+
  02926: 20e8 0008              move.l 8(a0),(a0)+
  0292a: 5448                   addq.w #2,a0
  0292c: 30e8 0008              move.w 8(a0),(a0)+
  02930: 20e8 0008              move.l 8(a0),(a0)+
  02934: 5448                   addq.w #2,a0
  02936: 30e8 0008              move.w 8(a0),(a0)+
  0293a: 20e8 0008              move.l 8(a0),(a0)+
  0293e: 5448                   addq.w #2,a0
  02940: 30e8 0008              move.w 8(a0),(a0)+
  02944: 20e8 0008              move.l 8(a0),(a0)+
  02948: 5448                   addq.w #2,a0
  0294a: 30e8 0008              move.w 8(a0),(a0)+
  0294e: 20e8 0008              move.l 8(a0),(a0)+
  02952: 5448                   addq.w #2,a0
  02954: 30e8 0008              move.w 8(a0),(a0)+
  02958: 20e8 0008              move.l 8(a0),(a0)+
  0295c: 5448                   addq.w #2,a0
  0295e: 30e8 0008              move.w 8(a0),(a0)+
  02962: 20e8 0008              move.l 8(a0),(a0)+
  02966: 5448                   addq.w #2,a0
  02968: 30e8 0008              move.w 8(a0),(a0)+
  0296c: 20e8 0008              move.l 8(a0),(a0)+
  02970: 5448                   addq.w #2,a0
  02972: 30e8 0008              move.w 8(a0),(a0)+
  02976: 20e8 0008              move.l 8(a0),(a0)+
  0297a: 5448                   addq.w #2,a0
  0297c: 30e8 0008              move.w 8(a0),(a0)+
  02980: 20e8 0008              move.l 8(a0),(a0)+
  02984: 5448                   addq.w #2,a0
  02986: 30e8 0008              move.w 8(a0),(a0)+
  0298a: 20e8 0008              move.l 8(a0),(a0)+
  0298e: 5448                   addq.w #2,a0
  02990: 30e8 0008              move.w 8(a0),(a0)+
  02994: 20e8 0008              move.l 8(a0),(a0)+
  02998: 51ce ff2c              dbf d6,$028c6
  0299c: 2079 0000 89e0         movea.l ($0089e0).l,a0
  029a2: 2279 0000 89dc         movea.l ($0089dc).l,a1
  029a8: d1fc 0000 80b8         adda.l #$000080b8,a0
  029ae: d3fc 0000 80b8         adda.l #$000080b8,a1
  029b4: 1169 0003 0002         move.b 3(a1),2(a0)
  029ba: 1169 0005 0004         move.b 5(a1),4(a0)
  029c0: 1169 0007 0006         move.b 7(a1),6(a0)
  029c6: d1fc 0000 00a0         adda.l #$000000a0,a0
  029cc: d3fc 0000 00a0         adda.l #$000000a0,a1
  029d2: 1169 0003 0002         move.b 3(a1),2(a0)
  029d8: 1169 0005 0004         move.b 5(a1),4(a0)
  029de: 1169 0007 0006         move.b 7(a1),6(a0)
  029e4: d1fc 0000 00a0         adda.l #$000000a0,a0
  029ea: d3fc 0000 00a0         adda.l #$000000a0,a1
  029f0: 1169 0003 0002         move.b 3(a1),2(a0)
  029f6: 1169 0005 0004         move.b 5(a1),4(a0)
  029fc: 1169 0007 0006         move.b 7(a1),6(a0)
  02a02: d1fc 0000 00a0         adda.l #$000000a0,a0
  02a08: d3fc 0000 00a0         adda.l #$000000a0,a1
  02a0e: 1169 0003 0002         move.b 3(a1),2(a0)
  02a14: 1169 0005 0004         move.b 5(a1),4(a0)
  02a1a: 1169 0007 0006         move.b 7(a1),6(a0)
  02a20: d1fc 0000 00a0         adda.l #$000000a0,a0
  02a26: d3fc 0000 00a0         adda.l #$000000a0,a1
  02a2c: 1169 0003 0002         move.b 3(a1),2(a0)
  02a32: 1169 0005 0004         move.b 5(a1),4(a0)
  02a38: 1169 0007 0006         move.b 7(a1),6(a0)
  02a3e: d1fc 0000 00a0         adda.l #$000000a0,a0
  02a44: d3fc 0000 00a0         adda.l #$000000a0,a1
  02a4a: 1169 0003 0002         move.b 3(a1),2(a0)
  02a50: 1169 0005 0004         move.b 5(a1),4(a0)
  02a56: 1169 0007 0006         move.b 7(a1),6(a0)
  02a5c: d1fc 0000 00a0         adda.l #$000000a0,a0
  02a62: d3fc 0000 00a0         adda.l #$000000a0,a1
  02a68: 1169 0003 0002         move.b 3(a1),2(a0)
  02a6e: 1169 0005 0004         move.b 5(a1),4(a0)
  02a74: 1169 0007 0006         move.b 7(a1),6(a0)
  02a7a: d1fc 0000 00a0         adda.l #$000000a0,a0
  02a80: d3fc 0000 00a0         adda.l #$000000a0,a1
  02a86: 1169 0003 0002         move.b 3(a1),2(a0)
  02a8c: 1169 0005 0004         move.b 5(a1),4(a0)
  02a92: 1169 0007 0006         move.b 7(a1),6(a0)
  02a98: d1fc 0000 00a0         adda.l #$000000a0,a0
  02a9e: d3fc 0000 00a0         adda.l #$000000a0,a1
  02aa4: 1169 0003 0002         move.b 3(a1),2(a0)
  02aaa: 1169 0005 0004         move.b 5(a1),4(a0)
  02ab0: 1169 0007 0006         move.b 7(a1),6(a0)
  02ab6: d1fc 0000 00a0         adda.l #$000000a0,a0
  02abc: d3fc 0000 00a0         adda.l #$000000a0,a1
  02ac2: 1169 0003 0002         move.b 3(a1),2(a0)
  02ac8: 1169 0005 0004         move.b 5(a1),4(a0)
  02ace: 1169 0007 0006         move.b 7(a1),6(a0)
  02ad4: d1fc 0000 00a0         adda.l #$000000a0,a0
  02ada: d3fc 0000 00a0         adda.l #$000000a0,a1
  02ae0: 1169 0003 0002         move.b 3(a1),2(a0)
  02ae6: 1169 0005 0004         move.b 5(a1),4(a0)
  02aec: 1169 0007 0006         move.b 7(a1),6(a0)
  02af2: d1fc 0000 00a0         adda.l #$000000a0,a0
  02af8: d3fc 0000 00a0         adda.l #$000000a0,a1
  02afe: 1169 0003 0002         move.b 3(a1),2(a0)
  02b04: 1169 0005 0004         move.b 5(a1),4(a0)
  02b0a: 1169 0007 0006         move.b 7(a1),6(a0)
  02b10: d1fc 0000 00a0         adda.l #$000000a0,a0
  02b16: d3fc 0000 00a0         adda.l #$000000a0,a1
  02b1c: 1169 0003 0002         move.b 3(a1),2(a0)
  02b22: 1169 0005 0004         move.b 5(a1),4(a0)
  02b28: 1169 0007 0006         move.b 7(a1),6(a0)
  02b2e: d1fc 0000 00a0         adda.l #$000000a0,a0
  02b34: d3fc 0000 00a0         adda.l #$000000a0,a1
  02b3a: 1169 0003 0002         move.b 3(a1),2(a0)
  02b40: 1169 0005 0004         move.b 5(a1),4(a0)
  02b46: 1169 0007 0006         move.b 7(a1),6(a0)
  02b4c: d1fc 0000 00a0         adda.l #$000000a0,a0
  02b52: d3fc 0000 00a0         adda.l #$000000a0,a1
  02b58: 1169 0003 0002         move.b 3(a1),2(a0)
  02b5e: 1169 0005 0004         move.b 5(a1),4(a0)
  02b64: 1169 0007 0006         move.b 7(a1),6(a0)
  02b6a: d1fc 0000 00a0         adda.l #$000000a0,a0
  02b70: d3fc 0000 00a0         adda.l #$000000a0,a1
  02b76: 1169 0003 0002         move.b 3(a1),2(a0)
  02b7c: 1169 0005 0004         move.b 5(a1),4(a0)
  02b82: 1169 0007 0006         move.b 7(a1),6(a0)
  02b88: d1fc 0000 00a0         adda.l #$000000a0,a0
  02b8e: d3fc 0000 00a0         adda.l #$000000a0,a1
  02b94: 1169 0003 0002         move.b 3(a1),2(a0)
  02b9a: 1169 0005 0004         move.b 5(a1),4(a0)
  02ba0: 1169 0007 0006         move.b 7(a1),6(a0)
  02ba6: d1fc 0000 00a0         adda.l #$000000a0,a0
  02bac: d3fc 0000 00a0         adda.l #$000000a0,a1
  02bb2: 1169 0003 0002         move.b 3(a1),2(a0)
  02bb8: 1169 0005 0004         move.b 5(a1),4(a0)
  02bbe: 1169 0007 0006         move.b 7(a1),6(a0)
  02bc4: d1fc 0000 00a0         adda.l #$000000a0,a0
  02bca: d3fc 0000 00a0         adda.l #$000000a0,a1
  02bd0: 1169 0003 0002         move.b 3(a1),2(a0)
  02bd6: 1169 0005 0004         move.b 5(a1),4(a0)
  02bdc: 1169 0007 0006         move.b 7(a1),6(a0)
  02be2: d1fc 0000 00a0         adda.l #$000000a0,a0
  02be8: d3fc 0000 00a0         adda.l #$000000a0,a1
  02bee: 1169 0003 0002         move.b 3(a1),2(a0)
  02bf4: 1169 0005 0004         move.b 5(a1),4(a0)
  02bfa: 1169 0007 0006         move.b 7(a1),6(a0)
  02c00: d1fc 0000 00a0         adda.l #$000000a0,a0
  02c06: d3fc 0000 00a0         adda.l #$000000a0,a1
  02c0c: 1169 0003 0002         move.b 3(a1),2(a0)
  02c12: 1169 0005 0004         move.b 5(a1),4(a0)
  02c18: 1169 0007 0006         move.b 7(a1),6(a0)
  02c1e: d1fc 0000 00a0         adda.l #$000000a0,a0
  02c24: d3fc 0000 00a0         adda.l #$000000a0,a1
  02c2a: 1169 0003 0002         move.b 3(a1),2(a0)
  02c30: 1169 0005 0004         move.b 5(a1),4(a0)
  02c36: 1169 0007 0006         move.b 7(a1),6(a0)
  02c3c: d1fc 0000 00a0         adda.l #$000000a0,a0
  02c42: d3fc 0000 00a0         adda.l #$000000a0,a1
  02c48: 1169 0003 0002         move.b 3(a1),2(a0)
  02c4e: 1169 0005 0004         move.b 5(a1),4(a0)
  02c54: 1169 0007 0006         move.b 7(a1),6(a0)
  02c5a: d1fc 0000 00a0         adda.l #$000000a0,a0
  02c60: d3fc 0000 00a0         adda.l #$000000a0,a1
  02c66: 1169 0003 0002         move.b 3(a1),2(a0)
  02c6c: 1169 0005 0004         move.b 5(a1),4(a0)
  02c72: 1169 0007 0006         move.b 7(a1),6(a0)
  02c78: d1fc 0000 00a0         adda.l #$000000a0,a0
  02c7e: d3fc 0000 00a0         adda.l #$000000a0,a1
  02c84: 1169 0003 0002         move.b 3(a1),2(a0)
  02c8a: 1169 0005 0004         move.b 5(a1),4(a0)
  02c90: 1169 0007 0006         move.b 7(a1),6(a0)
  02c96: d1fc 0000 00a0         adda.l #$000000a0,a0
  02c9c: d3fc 0000 00a0         adda.l #$000000a0,a1
  02ca2: 1169 0003 0002         move.b 3(a1),2(a0)
  02ca8: 1169 0005 0004         move.b 5(a1),4(a0)
  02cae: 1169 0007 0006         move.b 7(a1),6(a0)
  02cb4: d1fc 0000 00a0         adda.l #$000000a0,a0
  02cba: d3fc 0000 00a0         adda.l #$000000a0,a1
  02cc0: 1169 0003 0002         move.b 3(a1),2(a0)
  02cc6: 1169 0005 0004         move.b 5(a1),4(a0)
  02ccc: 1169 0007 0006         move.b 7(a1),6(a0)
  02cd2: d1fc 0000 00a0         adda.l #$000000a0,a0
  02cd8: d3fc 0000 00a0         adda.l #$000000a0,a1
  02cde: 1169 0003 0002         move.b 3(a1),2(a0)
  02ce4: 1169 0005 0004         move.b 5(a1),4(a0)
  02cea: 1169 0007 0006         move.b 7(a1),6(a0)
  02cf0: d1fc 0000 00a0         adda.l #$000000a0,a0
  02cf6: d3fc 0000 00a0         adda.l #$000000a0,a1
  02cfc: 1169 0003 0002         move.b 3(a1),2(a0)
  02d02: 1169 0005 0004         move.b 5(a1),4(a0)
  02d08: 1169 0007 0006         move.b 7(a1),6(a0)
  02d0e: d1fc 0000 00a0         adda.l #$000000a0,a0
  02d14: d3fc 0000 00a0         adda.l #$000000a0,a1
  02d1a: 1169 0003 0002         move.b 3(a1),2(a0)
  02d20: 1169 0005 0004         move.b 5(a1),4(a0)
  02d26: 1169 0007 0006         move.b 7(a1),6(a0)
  02d2c: d1fc 0000 00a0         adda.l #$000000a0,a0
  02d32: d3fc 0000 00a0         adda.l #$000000a0,a1
  02d38: 1169 0003 0002         move.b 3(a1),2(a0)
  02d3e: 1169 0005 0004         move.b 5(a1),4(a0)
  02d44: 1169 0007 0006         move.b 7(a1),6(a0)
  02d4a: d1fc 0000 00a0         adda.l #$000000a0,a0
  02d50: d3fc 0000 00a0         adda.l #$000000a0,a1
  02d56: 1169 0003 0002         move.b 3(a1),2(a0)
  02d5c: 1169 0005 0004         move.b 5(a1),4(a0)
  02d62: 1169 0007 0006         move.b 7(a1),6(a0)
  02d68: d1fc 0000 00a0         adda.l #$000000a0,a0
  02d6e: d3fc 0000 00a0         adda.l #$000000a0,a1
  02d74: 0c79 0000 0000 8a0e    cmpi.w #$0,($008a0e).l
  02d7c: 6700 02b4              beq.w $03032  ; nextletter

lett.1: ; 0x02d80
  02d80: 2079 0000 8a0a         movea.l ($008a0a).l,a0
  02d86: 2279 0000 89e0         movea.l ($0089e0).l,a1
  02d8c: d3fc 0000 80b8         adda.l #$000080b8,a1
  02d92: 5288                   addq.l #1,a0
  02d94: 1358 0003              move.b (a0)+,3(a1)
  02d98: 1358 0005              move.b (a0)+,5(a1)
  02d9c: 1358 0007              move.b (a0)+,7(a1)
  02da0: d3fc 0000 00a0         adda.l #$000000a0,a1
  02da6: 5288                   addq.l #1,a0
  02da8: 1358 0003              move.b (a0)+,3(a1)
  02dac: 1358 0005              move.b (a0)+,5(a1)
  02db0: 1358 0007              move.b (a0)+,7(a1)
  02db4: d3fc 0000 00a0         adda.l #$000000a0,a1
  02dba: 5288                   addq.l #1,a0
  02dbc: 1358 0003              move.b (a0)+,3(a1)
  02dc0: 1358 0005              move.b (a0)+,5(a1)
  02dc4: 1358 0007              move.b (a0)+,7(a1)
  02dc8: d3fc 0000 00a0         adda.l #$000000a0,a1
  02dce: 5288                   addq.l #1,a0
  02dd0: 1358 0003              move.b (a0)+,3(a1)
  02dd4: 1358 0005              move.b (a0)+,5(a1)
  02dd8: 1358 0007              move.b (a0)+,7(a1)
  02ddc: d3fc 0000 00a0         adda.l #$000000a0,a1
  02de2: 5288                   addq.l #1,a0
  02de4: 1358 0003              move.b (a0)+,3(a1)
  02de8: 1358 0005              move.b (a0)+,5(a1)
  02dec: 1358 0007              move.b (a0)+,7(a1)
  02df0: d3fc 0000 00a0         adda.l #$000000a0,a1
  02df6: 5288                   addq.l #1,a0
  02df8: 1358 0003              move.b (a0)+,3(a1)
  02dfc: 1358 0005              move.b (a0)+,5(a1)
  02e00: 1358 0007              move.b (a0)+,7(a1)
  02e04: d3fc 0000 00a0         adda.l #$000000a0,a1
  02e0a: 5288                   addq.l #1,a0
  02e0c: 1358 0003              move.b (a0)+,3(a1)
  02e10: 1358 0005              move.b (a0)+,5(a1)
  02e14: 1358 0007              move.b (a0)+,7(a1)
  02e18: d3fc 0000 00a0         adda.l #$000000a0,a1
  02e1e: 5288                   addq.l #1,a0
  02e20: 1358 0003              move.b (a0)+,3(a1)
  02e24: 1358 0005              move.b (a0)+,5(a1)
  02e28: 1358 0007              move.b (a0)+,7(a1)
  02e2c: d3fc 0000 00a0         adda.l #$000000a0,a1
  02e32: 5288                   addq.l #1,a0
  02e34: 1358 0003              move.b (a0)+,3(a1)
  02e38: 1358 0005              move.b (a0)+,5(a1)
  02e3c: 1358 0007              move.b (a0)+,7(a1)
  02e40: d3fc 0000 00a0         adda.l #$000000a0,a1
  02e46: 5288                   addq.l #1,a0
  02e48: 1358 0003              move.b (a0)+,3(a1)
  02e4c: 1358 0005              move.b (a0)+,5(a1)
  02e50: 1358 0007              move.b (a0)+,7(a1)
  02e54: d3fc 0000 00a0         adda.l #$000000a0,a1
  02e5a: 5288                   addq.l #1,a0
  02e5c: 1358 0003              move.b (a0)+,3(a1)
  02e60: 1358 0005              move.b (a0)+,5(a1)
  02e64: 1358 0007              move.b (a0)+,7(a1)
  02e68: d3fc 0000 00a0         adda.l #$000000a0,a1
  02e6e: 5288                   addq.l #1,a0
  02e70: 1358 0003              move.b (a0)+,3(a1)
  02e74: 1358 0005              move.b (a0)+,5(a1)
  02e78: 1358 0007              move.b (a0)+,7(a1)
  02e7c: d3fc 0000 00a0         adda.l #$000000a0,a1
  02e82: 5288                   addq.l #1,a0
  02e84: 1358 0003              move.b (a0)+,3(a1)
  02e88: 1358 0005              move.b (a0)+,5(a1)
  02e8c: 1358 0007              move.b (a0)+,7(a1)
  02e90: d3fc 0000 00a0         adda.l #$000000a0,a1
  02e96: 5288                   addq.l #1,a0
  02e98: 1358 0003              move.b (a0)+,3(a1)
  02e9c: 1358 0005              move.b (a0)+,5(a1)
  02ea0: 1358 0007              move.b (a0)+,7(a1)
  02ea4: d3fc 0000 00a0         adda.l #$000000a0,a1
  02eaa: 5288                   addq.l #1,a0
  02eac: 1358 0003              move.b (a0)+,3(a1)
  02eb0: 1358 0005              move.b (a0)+,5(a1)
  02eb4: 1358 0007              move.b (a0)+,7(a1)
  02eb8: d3fc 0000 00a0         adda.l #$000000a0,a1
  02ebe: 5288                   addq.l #1,a0
  02ec0: 1358 0003              move.b (a0)+,3(a1)
  02ec4: 1358 0005              move.b (a0)+,5(a1)
  02ec8: 1358 0007              move.b (a0)+,7(a1)
  02ecc: d3fc 0000 00a0         adda.l #$000000a0,a1
  02ed2: 5288                   addq.l #1,a0
  02ed4: 1358 0003              move.b (a0)+,3(a1)
  02ed8: 1358 0005              move.b (a0)+,5(a1)
  02edc: 1358 0007              move.b (a0)+,7(a1)
  02ee0: d3fc 0000 00a0         adda.l #$000000a0,a1
  02ee6: 5288                   addq.l #1,a0
  02ee8: 1358 0003              move.b (a0)+,3(a1)
  02eec: 1358 0005              move.b (a0)+,5(a1)
  02ef0: 1358 0007              move.b (a0)+,7(a1)
  02ef4: d3fc 0000 00a0         adda.l #$000000a0,a1
  02efa: 5288                   addq.l #1,a0
  02efc: 1358 0003              move.b (a0)+,3(a1)
  02f00: 1358 0005              move.b (a0)+,5(a1)
  02f04: 1358 0007              move.b (a0)+,7(a1)
  02f08: d3fc 0000 00a0         adda.l #$000000a0,a1
  02f0e: 5288                   addq.l #1,a0
  02f10: 1358 0003              move.b (a0)+,3(a1)
  02f14: 1358 0005              move.b (a0)+,5(a1)
  02f18: 1358 0007              move.b (a0)+,7(a1)
  02f1c: d3fc 0000 00a0         adda.l #$000000a0,a1
  02f22: 5288                   addq.l #1,a0
  02f24: 1358 0003              move.b (a0)+,3(a1)
  02f28: 1358 0005              move.b (a0)+,5(a1)
  02f2c: 1358 0007              move.b (a0)+,7(a1)
  02f30: d3fc 0000 00a0         adda.l #$000000a0,a1
  02f36: 5288                   addq.l #1,a0
  02f38: 1358 0003              move.b (a0)+,3(a1)
  02f3c: 1358 0005              move.b (a0)+,5(a1)
  02f40: 1358 0007              move.b (a0)+,7(a1)
  02f44: d3fc 0000 00a0         adda.l #$000000a0,a1
  02f4a: 5288                   addq.l #1,a0
  02f4c: 1358 0003              move.b (a0)+,3(a1)
  02f50: 1358 0005              move.b (a0)+,5(a1)
  02f54: 1358 0007              move.b (a0)+,7(a1)
  02f58: d3fc 0000 00a0         adda.l #$000000a0,a1
  02f5e: 5288                   addq.l #1,a0
  02f60: 1358 0003              move.b (a0)+,3(a1)
  02f64: 1358 0005              move.b (a0)+,5(a1)
  02f68: 1358 0007              move.b (a0)+,7(a1)
  02f6c: d3fc 0000 00a0         adda.l #$000000a0,a1
  02f72: 5288                   addq.l #1,a0
  02f74: 1358 0003              move.b (a0)+,3(a1)
  02f78: 1358 0005              move.b (a0)+,5(a1)
  02f7c: 1358 0007              move.b (a0)+,7(a1)
  02f80: d3fc 0000 00a0         adda.l #$000000a0,a1
  02f86: 5288                   addq.l #1,a0
  02f88: 1358 0003              move.b (a0)+,3(a1)
  02f8c: 1358 0005              move.b (a0)+,5(a1)
  02f90: 1358 0007              move.b (a0)+,7(a1)
  02f94: d3fc 0000 00a0         adda.l #$000000a0,a1
  02f9a: 5288                   addq.l #1,a0
  02f9c: 1358 0003              move.b (a0)+,3(a1)
  02fa0: 1358 0005              move.b (a0)+,5(a1)
  02fa4: 1358 0007              move.b (a0)+,7(a1)
  02fa8: d3fc 0000 00a0         adda.l #$000000a0,a1
  02fae: 5288                   addq.l #1,a0
  02fb0: 1358 0003              move.b (a0)+,3(a1)
  02fb4: 1358 0005              move.b (a0)+,5(a1)
  02fb8: 1358 0007              move.b (a0)+,7(a1)
  02fbc: d3fc 0000 00a0         adda.l #$000000a0,a1
  02fc2: 5288                   addq.l #1,a0
  02fc4: 1358 0003              move.b (a0)+,3(a1)
  02fc8: 1358 0005              move.b (a0)+,5(a1)
  02fcc: 1358 0007              move.b (a0)+,7(a1)
  02fd0: d3fc 0000 00a0         adda.l #$000000a0,a1
  02fd6: 5288                   addq.l #1,a0
  02fd8: 1358 0003              move.b (a0)+,3(a1)
  02fdc: 1358 0005              move.b (a0)+,5(a1)
  02fe0: 1358 0007              move.b (a0)+,7(a1)
  02fe4: d3fc 0000 00a0         adda.l #$000000a0,a1
  02fea: 5288                   addq.l #1,a0
  02fec: 1358 0003              move.b (a0)+,3(a1)
  02ff0: 1358 0005              move.b (a0)+,5(a1)
  02ff4: 1358 0007              move.b (a0)+,7(a1)
  02ff8: d3fc 0000 00a0         adda.l #$000000a0,a1
  02ffe: 5288                   addq.l #1,a0
  03000: 1358 0003              move.b (a0)+,3(a1)
  03004: 1358 0005              move.b (a0)+,5(a1)
  03008: 1358 0007              move.b (a0)+,7(a1)
  0300c: d3fc 0000 00a0         adda.l #$000000a0,a1
  03012: 23c8 0000 8a0a         move.l a0,($008a0a).l
  03018: 0679 0001 0000 8a0e    addi.w #$1,($008a0e).l
  03020: 0c79 0004 0000 8a0e    cmpi.w #$4,($008a0e).l
  03028: 6606                   bne.s $03030
  0302a: 4279 0000 8a0e         clr.w ($008a0e).l
  03030: 4e75                   rts

nextletter: ; 0x03032
  03032: 4281                   clr.l d1
  03034: 2079 0000 8a10         movea.l ($008a10).l,a0
  0303a: 1218                   move.b (a0)+,d1
  0303c: 23c8 0000 8a10         move.l a0,($008a10).l
  03042: b23c 00ff              cmp.b #$ff,d1
  03046: 660c                   bne.s $03054  ; lett.2
  03048: 23fc 0000 9920 0000 8a10 move.l #$00009920,($008a10).l
  03052: 60de                   bra.s $03032  ; nextletter

lett.2: ; 0x03054
  03054: 6124                   bsr.s $0307a  ; speciallett
  03056: 0481 0000 0041         subi.l #$41,d1
  0305c: b2bc 0000 0000         cmp.l #$00000000,d1
  03062: 6bce                   bmi.s $03032  ; nextletter
  03064: c2fc 0200              mulu.w #$0200,d1
  03068: 43f9 0000 b4d2         lea ($00b4d2).l,a1
  0306e: d3c1                   adda.l d1,a1
  03070: 23c9 0000 8a0a         move.l a1,($008a0a).l
  03076: 6000 fd08              bra.w $02d80  ; lett.1

speciallett: ; 0x0307a
  0307a: b2bc 0000 0020         cmp.l #$00000020,d1
  03080: 6700 00bc              beq.w $0313e  ; l.space
  03084: b2bc 0000 002b         cmp.l #$0000002b,d1
  0308a: 6700 00ba              beq.w $03146  ; l.plus
  0308e: b2bc 0000 0021         cmp.l #$00000021,d1
  03094: 6700 00b8              beq.w $0314e  ; l.ex
  03098: b2bc 0000 003f         cmp.l #$0000003f,d1
  0309e: 6700 00b6              beq.w $03156  ; l.que
  030a2: b2bc 0000 002e         cmp.l #$0000002e,d1
  030a8: 6700 00b4              beq.w $0315e  ; l.dot
  030ac: b2bc 0000 002c         cmp.l #$0000002c,d1
  030b2: 6700 00b2              beq.w $03166  ; l.comma
  030b6: b2bc 0000 0028         cmp.l #$00000028,d1
  030bc: 6700 00b0              beq.w $0316e  ; l.obrak
  030c0: b2bc 0000 0029         cmp.l #$00000029,d1
  030c6: 6700 00ae              beq.w $03176  ; l.cbrak
  030ca: b2bc 0000 0027         cmp.l #$00000027,d1
  030d0: 6700 00ac              beq.w $0317e  ; l.app
  030d4: b2bc 0000 003a         cmp.l #$0000003a,d1
  030da: 6700 0042              beq.w $0311e  ; l.colon
  030de: b2bc 0000 003b         cmp.l #$0000003b,d1
  030e4: 6700 0040              beq.w $03126  ; l.semi
  030e8: b2bc 0000 0022         cmp.l #$00000022,d1
  030ee: 6700 003e              beq.w $0312e  ; l.quote
  030f2: b2bc 0000 002d         cmp.l #$0000002d,d1
  030f8: 6700 003c              beq.w $03136  ; l.minus
  030fc: b2bc 0000 0030         cmp.l #$00000030,d1
  03102: 6c00 0004              bge.w $03108  ; l.num

l.rts: ; 0x03106
  03106: 4e75                   rts

l.num: ; 0x03108
  03108: b2bc 0000 0039         cmp.l #$00000039,d1
  0310e: 6ef6                   bgt.s $03106  ; l.rts
  03110: 0481 0000 0030         subi.l #$30,d1
  03116: 0681 0000 0069         addi.l #$69,d1
  0311c: 4e75                   rts

l.colon: ; 0x0311e
  0311e: 223c 0000 0064         move.l #$00000064,d1
  03124: 4e75                   rts

l.semi: ; 0x03126
  03126: 223c 0000 0065         move.l #$00000065,d1
  0312c: 4e75                   rts

l.quote: ; 0x0312e
  0312e: 223c 0000 005d         move.l #$0000005d,d1
  03134: 4e75                   rts

l.minus: ; 0x03136
  03136: 223c 0000 005e         move.l #$0000005e,d1
  0313c: 4e75                   rts

l.space: ; 0x0313e
  0313e: 223c 0000 0068         move.l #$00000068,d1
  03144: 4e75                   rts

l.plus: ; 0x03146
  03146: 223c 0000 0066         move.l #$00000066,d1
  0314c: 4e75                   rts

l.ex: ; 0x0314e
  0314e: 223c 0000 005f         move.l #$0000005f,d1
  03154: 4e75                   rts

l.que: ; 0x03156
  03156: 223c 0000 0060         move.l #$00000060,d1
  0315c: 4e75                   rts

l.dot: ; 0x0315e
  0315e: 223c 0000 005b         move.l #$0000005b,d1
  03164: 4e75                   rts

l.comma: ; 0x03166
  03166: 223c 0000 005c         move.l #$0000005c,d1
  0316c: 4e75                   rts

l.obrak: ; 0x0316e
  0316e: 223c 0000 0061         move.l #$00000061,d1
  03174: 4e75                   rts

l.cbrak: ; 0x03176
  03176: 223c 0000 0062         move.l #$00000062,d1
  0317c: 4e75                   rts

l.app: ; 0x0317e
  0317e: 223c 0000 0063         move.l #$00000063,d1
  03184: 4e75                   rts

preshift: ; 0x03186
  03186: 3c3c 000f              move.w #$000f,d6
  0318a: 47f9 0001 e8a0         lea ($01e8a0).l,a3
  03190: 45f9 0001 d4a0         lea ($01d4a0).l,a2

pre: ; 0x03196
  03196: 2e3c 0000 04ff         move.l #$000004ff,d7

pre1: ; 0x0319c
  0319c: 26da                   move.l (a2)+,(a3)+
  0319e: 51cf fffc              dbf d7,$0319c
  031a2: 204b                   movea.l a3,a0
  031a4: 91fc 0000 1400         suba.l #$00001400,a0
  031aa: 2848                   movea.l a0,a4
  031ac: 6100 0020              bsr.w $031ce  ; shift1
  031b0: 204c                   movea.l a4,a0
  031b2: 5448                   addq.w #2,a0
  031b4: 6100 0018              bsr.w $031ce  ; shift1
  031b8: 204c                   movea.l a4,a0
  031ba: 5848                   addq.w #4,a0
  031bc: 6100 0010              bsr.w $031ce  ; shift1
  031c0: 204c                   movea.l a4,a0
  031c2: 5c48                   addq.w #6,a0
  031c4: 6100 0008              bsr.w $031ce  ; shift1
  031c8: 51ce ffcc              dbf d6,$03196
  031cc: 4e75                   rts

shift1: ; 0x031ce
  031ce: 7e1f                   moveq #31,d7

shifty: ; 0x031d0
  031d0: e5e8 0078              roxl.w 120(a0)
  031d4: e5e8 0070              roxl.w 112(a0)
  031d8: e5e8 0068              roxl.w 104(a0)
  031dc: e5e8 0060              roxl.w 96(a0)
  031e0: e5e8 0058              roxl.w 88(a0)
  031e4: e5e8 0050              roxl.w 80(a0)
  031e8: e5e8 0048              roxl.w 72(a0)
  031ec: e5e8 0040              roxl.w 64(a0)
  031f0: e5e8 0038              roxl.w 56(a0)
  031f4: e5e8 0030              roxl.w 48(a0)
  031f8: e5e8 0028              roxl.w 40(a0)
  031fc: e5e8 0020              roxl.w 32(a0)
  03200: e5e8 0018              roxl.w 24(a0)
  03204: e5e8 0010              roxl.w 16(a0)
  03208: e5e8 0008              roxl.w 8(a0)
  0320c: e5d0                   roxl.w (a0)
  0320e: d1fc 0000 00a0         adda.l #$000000a0,a0
  03214: 51cf ffba              dbf d7,$031d0
  03218: 4e75                   rts

bytebend: ; 0x0321a
  0321a: 2a79 0000 8a24         movea.l ($008a24).l,a5
  03220: 0c2d 00ff 0034         cmpi.b #$ff,52(a5)
  03226: 6606                   bne.s $0322e  ; w.cont2
  03228: 4bf9 0000 9226         lea ($009226).l,a5

w.cont2: ; 0x0322e
  0322e: 528d                   addq.l #1,a5
  03230: 23cd 0000 8a24         move.l a5,($008a24).l
  03236: 538d                   subq.l #1,a5
  03238: 2e3c 0000 001f         move.l #$0000001f,d7
  0323e: 4282                   clr.l d2

cloop: ; 0x03240
  03240: 4280                   clr.l d0
  03242: 43f9 0003 00a0         lea ($0300a0).l,a1
  03248: 101d                   move.b (a5)+,d0
  0324a: 0200 000f              andi.b #$f,d0
  0324e: c0fc 1400              mulu.w #$1400,d0
  03252: 93c0                   suba.l d0,a1
  03254: d3c2                   adda.l d2,a1
  03256: 2079 0000 89e0         movea.l ($0089e0).l,a0
  0325c: d1fc 0000 7dc0         adda.l #$00007dc0,a0
  03262: d1c2                   adda.l d2,a0
  03264: 0682 0000 00a0         addi.l #$a0,d2
  0326a: 3091                   move.w (a1),(a0)
  0326c: 3169 0008 0008         move.w 8(a1),8(a0)
  03272: 3169 0010 0010         move.w 16(a1),16(a0)
  03278: 3169 0018 0018         move.w 24(a1),24(a0)
  0327e: 3169 0020 0020         move.w 32(a1),32(a0)
  03284: 3169 0028 0028         move.w 40(a1),40(a0)
  0328a: 3169 0030 0030         move.w 48(a1),48(a0)
  03290: 3169 0038 0038         move.w 56(a1),56(a0)
  03296: 3169 0040 0040         move.w 64(a1),64(a0)
  0329c: 3169 0048 0048         move.w 72(a1),72(a0)
  032a2: 3169 0050 0050         move.w 80(a1),80(a0)
  032a8: 3169 0058 0058         move.w 88(a1),88(a0)
  032ae: 51cf ff90              dbf d7,$03240
  032b2: 4e75                   rts

swapscrn: ; 0x032b4
  032b4: 2039 0000 89dc         move.l ($0089dc).l,d0
  032ba: 23f9 0000 89e0 0000 89dc move.l ($0089e0).l,($0089dc).l
  032c4: 23c0 0000 89e0         move.l d0,($0089e0).l
  032ca: e048                   lsr.w #8,d0
  032cc: 21c0 8200              move.l d0,($ffff8200).w
  032d0: 4e75                   rts

vbl: ; 0x032d2
  032d2: 48e7 fffe              movem.l d0-d7/a0-a6,-(sp)
  032d6: 13fc 0001 0000 3be8    move.b #$01,($003be8).l
  032de: 6100 0924              bsr.w $03c04
  032e2: 0c79 0001 0000 89d6    cmpi.w #$1,($0089d6).l
  032ea: 6610                   bne.s $032fc
  032ec: 4cf9 00ff 0000 89b6    movem.l ($0089b6).l,d0-d7
  032f4: 48f8 00ff 8240         movem.l d0-d7,($ffff8240).w  ; PAL0
  032fa: 602c                   bra.s $03328
  032fc: 21fc 0000 338a 0120    move.l #$0000338a,($0120).w  ; VEC_TB
  03304: 11fc 0001 fa21         move.b #$01,($fffffa21).w  ; MFP_TBDR
  0330a: 11fc 0008 fa1b         move.b #$08,($fffffa1b).w  ; MFP_TBCR
  03310: 23fc 0000 3b3c 0000 8a34 move.l #$00003b3c,($008a34).l
  0331a: 4cf9 00ff 0000 8946    movem.l ($008946).l,d0-d7
  03322: 48f8 00ff 8240         movem.l d0-d7,($ffff8240).w  ; PAL0
  03328: 4cdf 7fff              movem.l (sp)+,d0-d7/a0-a6

rte: ; 0x0332c
  0332c: 4e73                   rte

vbl2: ; 0x0332e
  0332e: 48e7 fffe              movem.l d0-d7/a0-a6,-(sp)
  03332: 13fc 0001 0000 3be8    move.b #$01,($003be8).l
  0333a: 6100 08c8              bsr.w $03c04
  0333e: 0c79 0001 0000 89d6    cmpi.w #$1,($0089d6).l
  03346: 6610                   bne.s $03358
  03348: 4cf9 00ff 0000 89b6    movem.l ($0089b6).l,d0-d7
  03350: 48f8 00ff 8240         movem.l d0-d7,($ffff8240).w  ; PAL0
  03356: 602c                   bra.s $03384
  03358: 21fc 0000 349a 0120    move.l #$0000349a,($0120).w  ; VEC_TB
  03360: 11fc 0001 fa21         move.b #$01,($fffffa21).w  ; MFP_TBDR
  03366: 11fc 0008 fa1b         move.b #$08,($fffffa1b).w  ; MFP_TBCR
  0336c: 23fc 0000 3b9e 0000 8a34 move.l #$00003b9e,($008a34).l
  03376: 4cf9 00ff 0000 8986    movem.l ($008986).l,d0-d7
  0337e: 48f8 00ff 8240         movem.l d0-d7,($ffff8240).w  ; PAL0
  03384: 4cdf 7fff              movem.l (sp)+,d0-d7/a0-a6
  03388: 4e73                   rte

hbla: ; 0x0338a
  0338a: 2f0e                   move.l a6,-(sp)
  0338c: 2c79 0000 8a34         movea.l ($008a34).l,a6
  03392: 31d6 8244              move.w (a6),($ffff8244).w
  03396: 31de 824c              move.w (a6)+,($ffff824c).w
  0339a: 6a18                   bpl.s $033b4  ; hbla1
  0339c: 4238 fa1b              clr.b ($fffffa1b).w  ; MFP_TBCR
  033a0: 31de fa20              move.w (a6)+,($fffffa20).w
  033a4: 660e                   bne.s $033b4  ; hbla1
  033a6: 11fc 0004 fa21         move.b #$04,($fffffa21).w  ; MFP_TBDR
  033ac: 21fc 0000 33c4 0120    move.l #$000033c4,($0120).w  ; VEC_TB

hbla1: ; 0x033b4
  033b4: 11fc 0008 fa1b         move.b #$08,($fffffa1b).w  ; MFP_TBCR
  033ba: 23ce 0000 8a34         move.l a6,($008a34).l
  033c0: 2c5f                   movea.l (sp)+,a6
  033c2: 4e73                   rte

noborder: ; 0x033c4
  033c4: 48e7 8082              movem.l d0/a0/a6,-(sp)
  033c8: 2c79 0000 8a34         movea.l ($008a34).l,a6
  033ce: 7000                   moveq #0,d0
  033d0: 4238 fa1b              clr.b ($fffffa1b).w  ; MFP_TBCR

hble1: ; 0x033d4
  033d4: 1039 ffff 8209         move.b ($ffff8209).l,d0  ; VIDCNT_L
  033da: b03c 00e0              cmp.b #$e0,d0
  033de: 63f4                   bls.s $033d4  ; hble1
  033e0: 41fa ff26              lea $03308(pc),a0
  033e4: 4ef0 0000              jmp 0(a0,d0.w)

hble2: ; 0x033e8
  033e8: 4e71                   nop
  033ea: 4e71                   nop
  033ec: 4e71                   nop
  033ee: 4e71                   nop
  033f0: 4e71                   nop
  033f2: 4e71                   nop
  033f4: 4e71                   nop
  033f6: 4e71                   nop
  033f8: 4e71                   nop
  033fa: 4e71                   nop
  033fc: 4e71                   nop
  033fe: 4e71                   nop
  03400: 4e71                   nop
  03402: 4e71                   nop
  03404: 4e71                   nop
  03406: 4e71                   nop
  03408: 4e71                   nop
  0340a: 4e71                   nop
  0340c: 4e71                   nop
  0340e: 4e71                   nop
  03410: 4e71                   nop
  03412: 4e71                   nop
  03414: 4e71                   nop
  03416: 4e71                   nop
  03418: 4e71                   nop
  0341a: 4e71                   nop
  0341c: 31de 8240              move.w (a6)+,($ffff8240).w  ; PAL0
  03420: 11fc 0000 820a         move.b #$00,($ffff820a).w  ; SYNCMODE
  03426: 4e71                   nop
  03428: 4e71                   nop
  0342a: 4e71                   nop
  0342c: 11fc 0002 820a         move.b #$02,($ffff820a).w  ; SYNCMODE
  03432: 21fc 0000 3462 0120    move.l #$00003462,($0120).w  ; VEC_TB
  0343a: 11fc 0008 fa1b         move.b #$08,($fffffa1b).w  ; MFP_TBCR

hble3: ; 0x03440
  03440: 48e7 ff00              movem.l d0-d7,-(sp)
  03444: 4cf9 00ff 0000 8966    movem.l ($008966).l,d0-d7
  0344c: 48f8 00ff 8240         movem.l d0-d7,($ffff8240).w  ; PAL0
  03452: 4cdf 00ff              movem.l (sp)+,d0-d7
  03456: 23ce 0000 8a34         move.l a6,($008a34).l
  0345c: 4cdf 4101              movem.l (sp)+,d0/a0/a6
  03460: 4e73                   rte

lhbla: ; 0x03462
  03462: 2f0e                   move.l a6,-(sp)
  03464: 2c79 0000 8a34         movea.l ($008a34).l,a6
  0346a: 33de ffff 8240         move.w (a6)+,($ffff8240).l  ; PAL0
  03470: 6a18                   bpl.s $0348a  ; lhbla1
  03472: 4238 fa1b              clr.b ($fffffa1b).w  ; MFP_TBCR
  03476: 31de fa20              move.w (a6)+,($fffffa20).w
  0347a: 660e                   bne.s $0348a  ; lhbla1
  0347c: 11fc 0004 fa21         move.b #$04,($fffffa21).w  ; MFP_TBDR
  03482: 21fc 0000 358e 0120    move.l #$0000358e,($0120).w  ; VEC_TB

lhbla1: ; 0x0348a
  0348a: 11fc 0008 fa1b         move.b #$08,($fffffa1b).w  ; MFP_TBCR
  03490: 23ce 0000 8a34         move.l a6,($008a34).l
  03496: 2c5f                   movea.l (sp)+,a6
  03498: 4e73                   rte

fhbla: ; 0x0349a
  0349a: 2f0e                   move.l a6,-(sp)
  0349c: 2c79 0000 8a34         movea.l ($008a34).l,a6
  034a2: 31de 8240              move.w (a6)+,($ffff8240).w  ; PAL0
  034a6: 6a18                   bpl.s $034c0  ; fhbla1
  034a8: 4238 fa1b              clr.b ($fffffa1b).w  ; MFP_TBCR
  034ac: 31de fa20              move.w (a6)+,($fffffa20).w
  034b0: 660e                   bne.s $034c0  ; fhbla1
  034b2: 11fc 0004 fa21         move.b #$04,($fffffa21).w  ; MFP_TBDR
  034b8: 21fc 0000 34d0 0120    move.l #$000034d0,($0120).w  ; VEC_TB

fhbla1: ; 0x034c0
  034c0: 11fc 0008 fa1b         move.b #$08,($fffffa1b).w  ; MFP_TBCR
  034c6: 23ce 0000 8a34         move.l a6,($008a34).l
  034cc: 2c5f                   movea.l (sp)+,a6
  034ce: 4e73                   rte

noborder1: ; 0x034d0
  034d0: 48e7 8082              movem.l d0/a0/a6,-(sp)
  034d4: 2c79 0000 8a34         movea.l ($008a34).l,a6
  034da: 7000                   moveq #0,d0
  034dc: 4238 fa1b              clr.b ($fffffa1b).w  ; MFP_TBCR

hblf1: ; 0x034e0
  034e0: 1039 ffff 8209         move.b ($ffff8209).l,d0  ; VIDCNT_L
  034e6: b03c 00e0              cmp.b #$e0,d0
  034ea: 63f4                   bls.s $034e0  ; hblf1
  034ec: 41fa ff26              lea $03414(pc),a0
  034f0: 4ef0 0000              jmp 0(a0,d0.w)

hblf2: ; 0x034f4
  034f4: 4e71                   nop
  034f6: 4e71                   nop
  034f8: 4e71                   nop
  034fa: 4e71                   nop
  034fc: 4e71                   nop
  034fe: 4e71                   nop
  03500: 4e71                   nop
  03502: 4e71                   nop
  03504: 4e71                   nop
  03506: 4e71                   nop
  03508: 4e71                   nop
  0350a: 4e71                   nop
  0350c: 4e71                   nop
  0350e: 4e71                   nop
  03510: 4e71                   nop
  03512: 4e71                   nop
  03514: 4e71                   nop
  03516: 4e71                   nop
  03518: 4e71                   nop
  0351a: 4e71                   nop
  0351c: 4e71                   nop
  0351e: 4e71                   nop
  03520: 4e71                   nop
  03522: 4e71                   nop
  03524: 4e71                   nop
  03526: 4e71                   nop
  03528: 31de 8240              move.w (a6)+,($ffff8240).w  ; PAL0
  0352c: 11fc 0000 820a         move.b #$00,($ffff820a).w  ; SYNCMODE
  03532: 4e71                   nop
  03534: 4e71                   nop
  03536: 4e71                   nop
  03538: 11fc 0002 820a         move.b #$02,($ffff820a).w  ; SYNCMODE
  0353e: 21fc 0000 3558 0120    move.l #$00003558,($0120).w  ; VEC_TB
  03546: 11fc 0008 fa1b         move.b #$08,($fffffa1b).w  ; MFP_TBCR

hblf3: ; 0x0354c
  0354c: 23ce 0000 8a34         move.l a6,($008a34).l
  03552: 4cdf 4101              movem.l (sp)+,d0/a0/a6
  03556: 4e73                   rte

lhblf: ; 0x03558
  03558: 2f0e                   move.l a6,-(sp)
  0355a: 2c79 0000 8a34         movea.l ($008a34).l,a6
  03560: 31de 8242              move.w (a6)+,($ffff8242).w
  03564: 6a18                   bpl.s $0357e  ; lhblf1
  03566: 4238 fa1b              clr.b ($fffffa1b).w  ; MFP_TBCR
  0356a: 31de fa20              move.w (a6)+,($fffffa20).w
  0356e: 660e                   bne.s $0357e  ; lhblf1
  03570: 11fc 0004 fa21         move.b #$04,($fffffa21).w  ; MFP_TBDR
  03576: 21fc 0000 358e 0120    move.l #$0000358e,($0120).w  ; VEC_TB

lhblf1: ; 0x0357e
  0357e: 11fc 0008 fa1b         move.b #$08,($fffffa1b).w  ; MFP_TBCR
  03584: 23ce 0000 8a34         move.l a6,($008a34).l
  0358a: 2c5f                   movea.l (sp)+,a6
  0358c: 4e73                   rte

loi: ; 0x0358e
  0358e: 4238 fa1b              clr.b ($fffffa1b).w  ; MFP_TBCR
  03592: 4e73                   rte

clrhbl: ; 0x03594
  03594: 3f3c 0008              move.w #$0008,-(sp)
  03598: 3f3c 001a              move.w #$001a,-(sp)
  0359c: 4e4e                   trap #14
  0359e: 588f                   addq.l #4,sp
  035a0: 4e75                   rts

depack: ; 0x035a2

decrunch: ; 0x035a2
  035a2: 48e7 ff00              movem.l d0-d7,-(sp)
  035a6: 48e7 00fe              movem.l a0-a6,-(sp)
  035aa: 0c98 4963 6521         cmpi.l #$49636521,(a0)+
  035b0: 6678                   bne.s $0362a  ; ice2_07
  035b2: 2018                   move.l (a0)+,d0
  035b4: 4bf0 08f8              lea -8(a0,d0.l),a5
  035b8: 2e98                   move.l (a0)+,(sp)
  035ba: 49e8 006c              lea 108(a0),a4
  035be: 2c4c                   movea.l a4,a6
  035c0: ddd7                   adda.l (sp),a6
  035c2: 264e                   movea.l a6,a3
  035c4: 224e                   movea.l a6,a1
  035c6: 45fa 0210              lea $037d8(pc),a2  ; decrun
  035ca: 7077                   moveq #119,d0

ice2_00: ; 0x035cc
  035cc: 1521                   move.b -(a1),-(a2)
  035ce: 51c8 fffc              dbf d0,$035cc
  035d2: 6100 008c              bsr.w $03660  ; ice2_0c
  035d6: 615c                   bsr.s $03634  ; ice2_08
  035d8: 6100 00b2              bsr.w $0368c  ; ice2_10
  035dc: 642c                   bcc.s $0360a  ; ice2_04
  035de: 224b                   movea.l a3,a1
  035e0: 3e3c 0f9f              move.w #$0f9f,d7

ice2_01: ; 0x035e4
  035e4: 7c03                   moveq #3,d6

ice2_02: ; 0x035e6
  035e6: 3821                   move.w -(a1),d4
  035e8: 7a03                   moveq #3,d5

ice2_03: ; 0x035ea
  035ea: d844                   add.w d4,d4
  035ec: d140                   addx.w d0,d0
  035ee: d844                   add.w d4,d4
  035f0: d341                   addx.w d1,d1
  035f2: d844                   add.w d4,d4
  035f4: d542                   addx.w d2,d2
  035f6: d844                   add.w d4,d4
  035f8: d743                   addx.w d3,d3
  035fa: 51cd ffee              dbf d5,$035ea
  035fe: 51ce ffe6              dbf d6,$035e6
  03602: 4891 000f              movem.w d0-d3,(a1)
  03606: 51cf ffdc              dbf d7,$035e4

ice2_04: ; 0x0360a
  0360a: 2017                   move.l (sp),d0
  0360c: 43ec ff88              lea -120(a4),a1

ice2_05: ; 0x03610
  03610: 12dc                   move.b (a4)+,(a1)+
  03612: 51c8 fffc              dbf d0,$03610
  03616: 0480 0001 0000         subi.l #$10000,d0
  0361c: 6af2                   bpl.s $03610  ; ice2_05
  0361e: 7077                   moveq #119,d0
  03620: 45fa 01b6              lea $037d8(pc),a2  ; decrun

ice2_06: ; 0x03624
  03624: 1722                   move.b -(a2),-(a3)
  03626: 51c8 fffc              dbf d0,$03624

ice2_07: ; 0x0362a
  0362a: 4cdf 00ff              movem.l (sp)+,d0-d7
  0362e: 4cdf 7f00              movem.l (sp)+,a0-a6
  03632: 4e75                   rts

ice2_08: ; 0x03634
  03634: 6156                   bsr.s $0368c  ; ice2_10
  03636: 6422                   bcc.s $0365a  ; ice2_0b
  03638: 7200                   moveq #0,d1
  0363a: 6150                   bsr.s $0368c  ; ice2_10
  0363c: 6416                   bcc.s $03654  ; ice2_0a
  0363e: 43fa 00f8              lea $03738(pc),a1  ; ice2_1e
  03642: 7604                   moveq #4,d3

ice2_09: ; 0x03644
  03644: 2021                   move.l -(a1),d0
  03646: 616a                   bsr.s $036b2  ; ice2_13
  03648: 4840                   swap d0
  0364a: b240                   cmp.w d0,d1
  0364c: 56cb fff6              dbne d3,$03644
  03650: d2a9 0014              add.l 20(a1),d1

ice2_0a: ; 0x03654
  03654: 1d25                   move.b -(a5),-(a6)
  03656: 51c9 fffc              dbf d1,$03654

ice2_0b: ; 0x0365a
  0365a: bdcc                   cmpa.l a4,a6
  0365c: 6e62                   bgt.s $036c0  ; ice2_16
  0365e: 4e75                   rts

ice2_0c: ; 0x03660
  03660: 7003                   moveq #3,d0

ice2_0d: ; 0x03662
  03662: 1e25                   move.b -(a5),d7
  03664: e09f                   ror.l #8,d7
  03666: 51c8 fffa              dbf d0,$03662
  0366a: 4e75                   rts

ice2_0e: ; 0x0366c
  0366c: 3e0d                   move.w a5,d7
  0366e: 0807 0000              btst #0,d7
  03672: 6606                   bne.s $0367a  ; ice2_0f
  03674: 2e25                   move.l -(a5),d7
  03676: df87                   addx.l d7,d7
  03678: 603e                   bra.s $036b8  ; ice2_15

ice2_0f: ; 0x0367a
  0367a: 2e2d fffb              move.l -5(a5),d7
  0367e: e18f                   lsl.l #8,d7
  03680: 1e25                   move.b -(a5),d7
  03682: 578d                   subq.l #3,a5
  03684: de87                   add.l d7,d7
  03686: 08c7 0000              bset #0,d7
  0368a: 602c                   bra.s $036b8  ; ice2_15

ice2_10: ; 0x0368c
  0368c: de87                   add.l d7,d7
  0368e: 6702                   beq.s $03692  ; ice2_11
  03690: 4e75                   rts

ice2_11: ; 0x03692
  03692: 3e0d                   move.w a5,d7
  03694: 0807 0000              btst #0,d7
  03698: 6606                   bne.s $036a0  ; ice2_12
  0369a: 2e25                   move.l -(a5),d7
  0369c: df87                   addx.l d7,d7
  0369e: 4e75                   rts

ice2_12: ; 0x036a0
  036a0: 2e2d fffb              move.l -5(a5),d7
  036a4: e18f                   lsl.l #8,d7
  036a6: 1e25                   move.b -(a5),d7
  036a8: 578d                   subq.l #3,a5
  036aa: de87                   add.l d7,d7
  036ac: 08c7 0000              bset #0,d7
  036b0: 4e75                   rts

ice2_13: ; 0x036b2
  036b2: 7200                   moveq #0,d1

ice2_14: ; 0x036b4
  036b4: de87                   add.l d7,d7
  036b6: 67b4                   beq.s $0366c  ; ice2_0e

ice2_15: ; 0x036b8
  036b8: d341                   addx.w d1,d1
  036ba: 51c8 fff8              dbf d0,$036b4
  036be: 4e75                   rts

ice2_16: ; 0x036c0
  036c0: 43fa 008a              lea $0374c(pc),a1  ; ice2_1f
  036c4: 7403                   moveq #3,d2

ice2_17: ; 0x036c6
  036c6: 61c4                   bsr.s $0368c  ; ice2_10
  036c8: 54ca fffc              dbcc d2,$036c6
  036cc: 7800                   moveq #0,d4
  036ce: 7200                   moveq #0,d1
  036d0: 1031 2001              move.b 1(a1,d2.w),d0
  036d4: 4880                   ext.w d0
  036d6: 6b02                   bmi.s $036da  ; ice2_18
  036d8: 61d8                   bsr.s $036b2  ; ice2_13

ice2_18: ; 0x036da
  036da: 1831 2006              move.b 6(a1,d2.w),d4
  036de: d841                   add.w d1,d4
  036e0: 671e                   beq.s $03700  ; ice2_1a
  036e2: 43fa 0072              lea $03756(pc),a1  ; ice2_20
  036e6: 7401                   moveq #1,d2

ice2_19: ; 0x036e8
  036e8: 61a2                   bsr.s $0368c  ; ice2_10
  036ea: 54ca fffc              dbcc d2,$036e8
  036ee: 7200                   moveq #0,d1
  036f0: 1031 2001              move.b 1(a1,d2.w),d0
  036f4: 4880                   ext.w d0
  036f6: 61ba                   bsr.s $036b2  ; ice2_13
  036f8: d442                   add.w d2,d2
  036fa: d271 2006              add.w 6(a1,d2.w),d1
  036fe: 6012                   bra.s $03712  ; ice2_1c

ice2_1a: ; 0x03700
  03700: 7200                   moveq #0,d1
  03702: 7005                   moveq #5,d0
  03704: 7400                   moveq #0,d2
  03706: 6184                   bsr.s $0368c  ; ice2_10
  03708: 6404                   bcc.s $0370e  ; ice2_1b
  0370a: 7008                   moveq #8,d0
  0370c: 7440                   moveq #64,d2

ice2_1b: ; 0x0370e
  0370e: 61a2                   bsr.s $036b2  ; ice2_13
  03710: d242                   add.w d2,d1

ice2_1c: ; 0x03712
  03712: 43f6 4002              lea 2(a6,d4.w),a1
  03716: d2c1                   adda.w d1,a1
  03718: 1d21                   move.b -(a1),-(a6)

ice2_1d: ; 0x0371a
  0371a: 1d21                   move.b -(a1),-(a6)
  0371c: 51cc fffc              dbf d4,$0371a
  03720: 6000 ff12              bra.w $03634  ; ice2_08
  03724: 7fff                   dc.w $7fff
  03726: 000e 00ff              ori.b #$ff,a6
  0372a: 0007 0007              ori.b #$7,d7
  0372e: 0002 0003              ori.b #$3,d2
  03732: 0001 0003              ori.b #$3,d1
  03736: 0001 0000              ori.b #$0,d1
  0373a: 010d 0000              movep.w 0(a5),d0
  0373e: 000e 0000              ori.b #$0,a6
  03742: 0007 0000              ori.b #$0,d7
  03746: 0004 0000              ori.b #$0,d4
  0374a: 0001 0901              ori.b #$901,d1
  0374e: 00ff                   dc.w $00ff
  03750: ff08                   lineF $ff08
  03752: 0402 0100              subi.b #$100,d2

ice2_20: ; 0x03756
  03756: 0b04                   btst d5,d4
  03758: 0700                   btst d3,d0
  0375a: 0120                   btst d0,-(a0)
  0375c: 0000 0020              ori.b #$20,d0

ice2_21: ; 0x03760
  03760: 0000 0000              ori.b #$0,d0
  03764: 0000 0000              ori.b #$0,d0
  03768: 0000 0000              ori.b #$0,d0
  0376c: 0000 0000              ori.b #$0,d0
  03770: 0000 0000              ori.b #$0,d0
  03774: 0000 0000              ori.b #$0,d0
  03778: 0000 0000              ori.b #$0,d0
  0377c: 0000 0000              ori.b #$0,d0
  03780: 0000 0000              ori.b #$0,d0
  03784: 0000 0000              ori.b #$0,d0
  03788: 0000 0000              ori.b #$0,d0
  0378c: 0000 0000              ori.b #$0,d0
  03790: 0000 0000              ori.b #$0,d0
  03794: 0000 0000              ori.b #$0,d0
  03798: 0000 0000              ori.b #$0,d0
  0379c: 0000 0000              ori.b #$0,d0
  037a0: 0000 0000              ori.b #$0,d0
  037a4: 0000 0000              ori.b #$0,d0
  037a8: 0000 0000              ori.b #$0,d0
  037ac: 0000 0000              ori.b #$0,d0
  037b0: 0000 0000              ori.b #$0,d0
  037b4: 0000 0000              ori.b #$0,d0
  037b8: 0000 0000              ori.b #$0,d0
  037bc: 0000 0000              ori.b #$0,d0
  037c0: 0000 0000              ori.b #$0,d0
  037c4: 0000 0000              ori.b #$0,d0
  037c8: 0000 0000              ori.b #$0,d0
  037cc: 0000 0000              ori.b #$0,d0
  037d0: 0000 0000              ori.b #$0,d0
  037d4: 0000 0000              ori.b #$0,d0

decrun: ; 0x037d8
  037d8: 48e7 fffe              movem.l d0-d7/a0-a6,-(sp)
  037dc: 0c98 4963 6521         cmpi.l #$49636521,(a0)+
  037e2: 6644                   bne.s $03828  ; ice_03
  037e4: 2018                   move.l (a0)+,d0
  037e6: 4bf0 08f8              lea -8(a0,d0.l),a5
  037ea: 2e98                   move.l (a0)+,(sp)
  037ec: 2849                   movea.l a1,a4
  037ee: 2c49                   movea.l a1,a6
  037f0: ddd7                   adda.l (sp),a6
  037f2: 264e                   movea.l a6,a3
  037f4: 6164                   bsr.s $0385a  ; ice_08
  037f6: 6136                   bsr.s $0382e  ; ice_04
  037f8: 6100 008c              bsr.w $03886  ; ice_0c
  037fc: 642a                   bcc.s $03828  ; ice_03
  037fe: 3e3c 0f9f              move.w #$0f9f,d7

ice_00: ; 0x03802
  03802: 7c03                   moveq #3,d6

ice_01: ; 0x03804
  03804: 3823                   move.w -(a3),d4
  03806: 7a03                   moveq #3,d5

ice_02: ; 0x03808
  03808: d844                   add.w d4,d4
  0380a: d140                   addx.w d0,d0
  0380c: d844                   add.w d4,d4
  0380e: d341                   addx.w d1,d1
  03810: d844                   add.w d4,d4
  03812: d542                   addx.w d2,d2
  03814: d844                   add.w d4,d4
  03816: d743                   addx.w d3,d3
  03818: 51cd ffee              dbf d5,$03808
  0381c: 51ce ffe6              dbf d6,$03804
  03820: 4893 000f              movem.w d0-d3,(a3)
  03824: 51cf ffdc              dbf d7,$03802

ice_03: ; 0x03828
  03828: 4cdf 7fff              movem.l (sp)+,d0-d7/a0-a6
  0382c: 4e75                   rts

ice_04: ; 0x0382e
  0382e: 6156                   bsr.s $03886  ; ice_0c
  03830: 6422                   bcc.s $03854  ; ice_07
  03832: 7200                   moveq #0,d1
  03834: 6150                   bsr.s $03886  ; ice_0c
  03836: 6416                   bcc.s $0384e  ; ice_06
  03838: 43fa 00f8              lea $03932(pc),a1  ; ice_1a
  0383c: 7604                   moveq #4,d3

ice_05: ; 0x0383e
  0383e: 2021                   move.l -(a1),d0
  03840: 616a                   bsr.s $038ac  ; ice_0f
  03842: 4840                   swap d0
  03844: b240                   cmp.w d0,d1
  03846: 56cb fff6              dbne d3,$0383e
  0384a: d2a9 0014              add.l 20(a1),d1

ice_06: ; 0x0384e
  0384e: 1d25                   move.b -(a5),-(a6)
  03850: 51c9 fffc              dbf d1,$0384e

ice_07: ; 0x03854
  03854: bdcc                   cmpa.l a4,a6
  03856: 6e62                   bgt.s $038ba  ; ice_12
  03858: 4e75                   rts

ice_08: ; 0x0385a
  0385a: 7003                   moveq #3,d0

ice_09: ; 0x0385c
  0385c: 1e25                   move.b -(a5),d7
  0385e: e09f                   ror.l #8,d7
  03860: 51c8 fffa              dbf d0,$0385c
  03864: 4e75                   rts

ice_0a: ; 0x03866
  03866: 3e0d                   move.w a5,d7
  03868: 0807 0000              btst #0,d7
  0386c: 6606                   bne.s $03874  ; ice_0b
  0386e: 2e25                   move.l -(a5),d7
  03870: df87                   addx.l d7,d7
  03872: 603e                   bra.s $038b2  ; ice_11

ice_0b: ; 0x03874
  03874: 2e2d fffb              move.l -5(a5),d7
  03878: e18f                   lsl.l #8,d7
  0387a: 1e25                   move.b -(a5),d7
  0387c: 578d                   subq.l #3,a5
  0387e: de87                   add.l d7,d7
  03880: 08c7 0000              bset #0,d7
  03884: 602c                   bra.s $038b2  ; ice_11

ice_0c: ; 0x03886
  03886: de87                   add.l d7,d7
  03888: 6702                   beq.s $0388c  ; ice_0d
  0388a: 4e75                   rts

ice_0d: ; 0x0388c
  0388c: 3e0d                   move.w a5,d7
  0388e: 0807 0000              btst #0,d7
  03892: 6606                   bne.s $0389a  ; ice_0e
  03894: 2e25                   move.l -(a5),d7
  03896: df87                   addx.l d7,d7
  03898: 4e75                   rts

ice_0e: ; 0x0389a
  0389a: 2e2d fffb              move.l -5(a5),d7
  0389e: e18f                   lsl.l #8,d7
  038a0: 1e25                   move.b -(a5),d7
  038a2: 578d                   subq.l #3,a5
  038a4: de87                   add.l d7,d7
  038a6: 08c7 0000              bset #0,d7
  038aa: 4e75                   rts

ice_0f: ; 0x038ac
  038ac: 7200                   moveq #0,d1

ice_10: ; 0x038ae
  038ae: de87                   add.l d7,d7
  038b0: 67b4                   beq.s $03866  ; ice_0a

ice_11: ; 0x038b2
  038b2: d341                   addx.w d1,d1
  038b4: 51c8 fff8              dbf d0,$038ae
  038b8: 4e75                   rts

ice_12: ; 0x038ba
  038ba: 43fa 008a              lea $03946(pc),a1  ; ice_1b
  038be: 7403                   moveq #3,d2

ice_13: ; 0x038c0
  038c0: 61c4                   bsr.s $03886  ; ice_0c
  038c2: 54ca fffc              dbcc d2,$038c0
  038c6: 7800                   moveq #0,d4
  038c8: 7200                   moveq #0,d1
  038ca: 1031 2001              move.b 1(a1,d2.w),d0
  038ce: 4880                   ext.w d0
  038d0: 6b02                   bmi.s $038d4  ; ice_14
  038d2: 61d8                   bsr.s $038ac  ; ice_0f

ice_14: ; 0x038d4
  038d4: 1831 2006              move.b 6(a1,d2.w),d4
  038d8: d841                   add.w d1,d4
  038da: 671e                   beq.s $038fa  ; ice_16
  038dc: 43fa 0072              lea $03950(pc),a1  ; ice_1c
  038e0: 7401                   moveq #1,d2

ice_15: ; 0x038e2
  038e2: 61a2                   bsr.s $03886  ; ice_0c
  038e4: 54ca fffc              dbcc d2,$038e2
  038e8: 7200                   moveq #0,d1
  038ea: 1031 2001              move.b 1(a1,d2.w),d0
  038ee: 4880                   ext.w d0
  038f0: 61ba                   bsr.s $038ac  ; ice_0f
  038f2: d442                   add.w d2,d2
  038f4: d271 2006              add.w 6(a1,d2.w),d1
  038f8: 6012                   bra.s $0390c  ; ice_18

ice_16: ; 0x038fa
  038fa: 7200                   moveq #0,d1
  038fc: 7005                   moveq #5,d0
  038fe: 7400                   moveq #0,d2
  03900: 6184                   bsr.s $03886  ; ice_0c
  03902: 6404                   bcc.s $03908  ; ice_17
  03904: 7008                   moveq #8,d0
  03906: 7440                   moveq #64,d2

ice_17: ; 0x03908
  03908: 61a2                   bsr.s $038ac  ; ice_0f
  0390a: d242                   add.w d2,d1

ice_18: ; 0x0390c
  0390c: 43f6 4002              lea 2(a6,d4.w),a1
  03910: d2c1                   adda.w d1,a1
  03912: 1d21                   move.b -(a1),-(a6)

ice_19: ; 0x03914
  03914: 1d21                   move.b -(a1),-(a6)
  03916: 51cc fffc              dbf d4,$03914
  0391a: 6000 ff12              bra.w $0382e  ; ice_04
  0391e: 7fff                   dc.w $7fff
  03920: 000e 00ff              ori.b #$ff,a6
  03924: 0007 0007              ori.b #$7,d7
  03928: 0002 0003              ori.b #$3,d2
  0392c: 0001 0003              ori.b #$3,d1
  03930: 0001 0000              ori.b #$0,d1
  03934: 010d 0000              movep.w 0(a5),d0
  03938: 000e 0000              ori.b #$0,a6
  0393c: 0007 0000              ori.b #$0,d7
  03940: 0004 0000              ori.b #$0,d4
  03944: 0001 0901              ori.b #$901,d1
  03948: 00ff                   dc.w $00ff
  0394a: ff08                   lineF $ff08
  0394c: 0402 0100              subi.b #$100,d2

ice_1c: ; 0x03950
  03950: 0b04                   btst d5,d4
  03952: 0700                   btst d3,d0
  03954: 0120                   btst d0,-(a0)
  03956: 0000 0020              ori.b #$20,d0