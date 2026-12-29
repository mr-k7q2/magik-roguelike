#!/usr/bin/env python3
"""Nevra flowing manuscript hand. Every letter meets its neighbours at a low ink baseline.
The encoding/phonology/lexicon stay untouched. Width and ascender/descender profiles vary."""
from pathlib import Path
from math import hypot, atan2, sin, cos, pi
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import RecordingPen
from fontTools.svgLib.path import parse_path

# width; paths in a 1000-em design space, all joins at y=315.
# Individually authored movement paths; loops, hooks, swashes and crossing strokes
# have different profiles. The small cutting separator does not join words.
SIGNS=[
(680,["M0 315 C110 315 128 475 229 585 C337 713 464 640 422 503 C395 416 270 405 287 509 C302 576 385 576 454 484 C534 378 548 315 680 315"]),
(545,["M0 315 C100 315 123 440 145 510 C179 627 339 690 378 601 C412 519 260 499 220 439 C172 366 257 315 545 315"]),
(440,["M0 315 C107 315 178 450 226 634 C264 784 182 841 135 784 C91 730 194 688 235 613 C288 514 273 315 440 315"]),
(660,["M0 315 C104 315 174 403 190 501 C218 642 399 680 475 540 C560 384 395 280 293 365 C186 483 334 573 458 471 C544 395 539 315 660 315"]),
(555,["M0 315 C88 315 127 391 168 480 C193 538 236 555 278 470 C324 361 323 236 402 196 C459 178 507 315 555 315"]),
(705,["M0 315 C122 315 158 497 198 657 C244 825 321 792 328 669 C331 596 221 473 279 409 C343 339 454 443 487 551 C516 648 613 653 633 553 C658 426 529 315 705 315"]),
(670,["M0 315 C122 315 128 495 255 540 C344 571 428 462 382 379 C302 241 167 280 198 401 C226 509 355 501 464 393 C549 315 593 315 670 315","M355 560 C380 683 457 728 519 709"]),
(425,["M0 315 C100 315 99 530 169 735 C204 839 300 809 277 723 C229 564 173 427 239 251 C276 157 348 99 360 197 C365 249 308 268 301 212 C289 132 401 205 425 315"]),
(775,["M0 315 C110 315 181 430 271 486 C366 532 456 503 428 413 C390 285 237 254 208 142 C181 32 319 22 367 129 C423 264 558 350 775 315"]),
(565,["M0 315 C82 315 116 476 131 594 C153 738 232 808 296 747 C345 702 315 567 264 493 C210 412 314 302 375 353 C469 426 329 238 404 142 C471 64 499 315 565 315"]),
(735,["M0 315 C119 315 174 476 283 659 C346 765 481 741 457 628 C434 514 291 503 314 434 C335 382 522 520 579 446 C636 379 639 315 735 315"]),
(410,["M0 315 C117 315 152 569 197 760 C220 842 268 829 276 772 C296 642 192 476 225 370 C244 308 333 315 410 315"]),
(885,["M0 315 C100 315 130 511 231 570 C312 615 328 489 349 445 C389 332 431 496 481 571 C544 665 639 599 645 471 C658 360 754 315 885 315"]),
(605,["M0 315 C115 315 150 532 267 527 C368 522 374 368 302 254 C254 175 156 111 210 55 C276 -17 404 161 440 244 C483 331 526 315 605 315"]),
(755,["M0 315 C110 315 177 418 193 535 C203 635 314 702 428 645 C533 599 506 476 394 482 C306 486 258 608 353 658 C462 711 595 490 624 403 C653 327 702 315 755 315"]),
(575,["M0 315 C95 315 130 431 216 523 C315 630 384 579 366 482 C347 389 265 364 223 411 C178 468 245 543 362 492 C465 449 442 315 575 315"]),
(720,["M0 315 C119 315 185 550 320 549 C400 546 444 485 399 423 C326 330 198 411 188 300 C176 205 328 170 398 229 C480 292 518 315 720 315"]),
(680,["M0 315 C110 315 172 422 214 527 C268 663 331 675 357 581 C392 450 312 370 417 369 C500 366 540 449 548 541 C552 586 513 629 463 615 C420 602 433 533 509 512 C593 488 584 315 680 315"]),
(460,["M0 315 C92 315 123 390 174 458 C231 542 324 530 331 451 C340 369 230 309 198 213 C171 113 325 102 345 205 C354 258 289 304 460 315"]),
(540,["M0 315 C112 315 140 504 243 720 C299 818 384 780 368 683 C354 588 220 472 255 385 C293 296 428 327 540 315","M104 493 C218 526 392 556 469 640"]),
(715,["M0 315 C115 315 156 449 263 548 C374 654 461 541 393 462 C297 347 218 473 175 409 C106 298 272 240 440 311 C552 357 576 315 715 315"]),
(840,["M0 315 C95 315 152 504 249 596 C338 680 420 592 389 512 C350 421 275 450 302 541 C341 677 497 707 576 609 C652 523 538 448 487 522 C449 596 553 632 607 520 C680 364 715 315 840 315"]),
(670,["M0 315 C105 315 131 445 191 617 C240 783 366 830 433 757 C505 676 424 581 315 624 C230 657 276 745 360 690 C469 623 462 315 670 315"]),
(505,["M0 315 C113 315 164 455 194 581 C231 738 315 796 365 732 C421 661 304 538 267 431 C213 260 389 163 437 253 C453 288 461 315 505 315"]),
(780,["M0 315 C92 315 127 475 212 527 C323 590 388 451 300 400 C229 366 146 458 230 582 C320 726 544 772 608 661 C648 585 553 540 491 586 C409 644 502 725 583 640 C680 530 646 315 780 315"]),
(410,["M125 340 C180 420 258 420 287 342 C260 269 180 260 125 340"]),
(760,["M0 315 C130 315 154 522 270 544 C407 566 437 394 331 361 C223 324 174 443 267 509 C393 595 447 689 550 646 C654 608 589 486 516 521 C447 556 511 621 592 542 C689 449 637 315 760 315"]),
(630,["M0 315 C120 315 159 466 190 584 C218 690 316 721 369 639 C444 538 332 431 252 483 C169 536 286 627 385 540 C490 453 412 205 508 158 C562 131 599 251 630 315"]),
(810,["M0 315 C118 315 144 400 193 494 C243 595 339 565 373 469 C396 405 456 372 507 480 C549 576 636 560 667 472 C709 360 741 315 810 315"]),
(570,["M0 315 C131 315 181 463 209 568 C247 712 342 784 389 694 C431 615 321 482 291 364 C266 234 341 97 450 92 C560 89 526 221 432 212 C329 201 409 315 570 315"]),
(765,["M0 315 C110 315 150 481 254 550 C351 615 460 521 421 420 C379 311 235 331 220 204 C211 89 345 83 397 207 C442 304 557 402 600 449 C666 525 674 315 765 315"]),
(660,["M0 315 C102 315 150 618 233 705 C312 788 384 696 333 600 C278 496 305 413 390 429 C473 445 429 578 494 582 C574 586 566 315 660 315","M153 578 C240 587 374 658 457 703"]),
]

def sample(path):
    p=RecordingPen();parse_path(path,p)
    groups=[];pts=[]
    for kind,args in p.value:
        if kind=='moveTo':
            if pts:groups.append(pts)
            pts=[args[0]]
        elif kind=='lineTo':pts.append(args[0])
        elif kind=='curveTo':
            a=pts[-1];b,c,d=args
            n=max(10,int((hypot(b[0]-a[0],b[1]-a[1])+hypot(c[0]-b[0],c[1]-b[1])+hypot(d[0]-c[0],d[1]-c[1]))/28))
            for j in range(1,n+1):
                t=j/n;u=1-t
                pts.append((u**3*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t**3*d[0],u**3*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t**3*d[1]))
        elif kind=='endPath' or kind=='closePath':
            if pts:groups.append(pts);pts=[]
    if pts:groups.append(pts)
    return groups

def contour(pen,pts):
    pts=[(round(x),round(y)) for x,y in pts]
    if len(set(pts))<3:return
    pen.moveTo(pts[0]);[pen.lineTo(p) for p in pts[1:]];pen.closePath()

def stroke(pen,pts,width):
    radii=[]
    for i,p in enumerate(pts):
        a=pts[max(0,i-1)];b=pts[min(len(pts)-1,i+1)]
        angle=atan2(b[1]-a[1],b[0]-a[0])
        # broad diagonal nib, smooth contrast; baseline joins intentionally thin and even.
        r=13+21*abs(sin(angle-.1))
        if (i<2 and p[0]<36) or (i>len(pts)-3 and p[0]>width-36):r=19
        radii.append(r)
    # Consistent clockwise contours overlap for the nonzero fill rule, without gaps at curls.
    for j,(a,b) in enumerate(zip(pts,pts[1:])):
        dx,dy=b[0]-a[0],b[1]-a[1];ll=hypot(dx,dy)
        if ll<.01:continue
        nx,ny=-dy/ll,dx/ll;r,s=radii[j],radii[j+1]
        contour(pen,[(a[0]+nx*r,a[1]+ny*r),(b[0]+nx*s,b[1]+ny*s),(b[0]-nx*s,b[1]-ny*s),(a[0]-nx*r,a[1]-ny*r)])
    for (x,y),r in zip(pts,radii):
        contour(pen,[(x+r*cos(-j*pi/6),y+r*sin(-j*pi/6)) for j in range(12)])


# Distinctive auxiliary signs only on otherwise-confusable pairs.
# All marks remain inside the advance, away from neighbour connections. Dots are
# smaller than letter loops; dashes are short pen cuts, not independent letters.
MARKS={
    3: [('dot',350,755)],                 # o vs a
    26:[('dot',341,767),('dot',454,767)],  # æ vs a/o/p
    14:[('dot',390,190)],                 # p vs a/o
    15:[('line',235,711,355,711)],         # r vs k/e
    17:[('line',285,195,425,195)],         # t vs p/a
    21:[('line',410,762,510,812)],         # sh vs ch/æ
    5: [('dot',390,187)],                 # b vs m
    28:[('dot',340,192),('dot',450,192)],  # ə vs m/b
    13:[('dot',254,645)],                 # n vs g/ŋ
    18:[('line',170,632,265,686)],         # v vs g/n
    30:[('dot',547,183),('dot',650,183)],  # ŋ vs g/n/v
}
def marks(pen,items):
    for kind,*q in items:
        if kind=='dot':
            x,y=q
            contour(pen,[(x+29*cos(-i*pi/6),y+29*sin(-i*pi/6)) for i in range(12)])
        else:
            x,y,X,Y=q;dx,dy=X-x,Y-y;ll=hypot(dx,dy)
            nx,ny=-dy/ll*18,dx/ll*18
            contour(pen,[(x+nx,y+ny),(X+nx,Y+ny),(X-nx,Y-ny),(x-nx,y-ny)])

def main():
    base=Path(__file__).resolve().parents[1]/'docs'/'font'
    f=TTFont(base/'nevra-script.ttf');mapping=f.getBestCmap();assert len(SIGNS)==32
    for i,(w,paths) in enumerate(SIGNS):
        name=mapping[0xe100+i];p=TTGlyphPen(None)
        for path in paths:
            for group in sample(path):stroke(p,group,w)
        marks(p,MARKS.get(i,[]))
        g=p.glyph();g.recalcBounds(f['glyf']);f['glyf'][name]=g
        # Actual zero-origin geometry means neighbouring glyphs overlap by 38 design units.
        # Separator is standalone, with deliberate margins.
        f['hmtx'].metrics[name]=(w,g.xMin)
    f.save(base/'nevra-script.ttf');f.flavor='woff';f.save(base/'nevra-script.woff')

if __name__=='__main__':main()
