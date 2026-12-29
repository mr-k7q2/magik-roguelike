#!/usr/bin/env python3
"""Hand-cut independent Nevra glyphs; preserve the encoded language, replace only type outlines."""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.svgLib.path import parse_path

# Each is a separately drawn filled silhouette, not a stroke-template permutation.
# y increases upwards. Outer outlines are clockwise; counters have opposite winding.
# Broad carved masses meet tapered cutting edges and deep, asymmetric counters.
DESIGNS=[
 # a — suspended gourd, broad dark shoulder, long curled tail
 (790,"M145 664 Q222 810 430 820 Q628 800 651 627 Q655 493 526 429 L409 382 Q330 330 377 230 L316 181 Q201 313 284 430 L339 471 Q163 468 145 664 Z M318 691 Q290 625 384 565 L457 558 Q560 635 496 691 Q411 756 318 691 Z"),
 # e — low broad scooped cutting blade (no counter)
 (880,"M92 742 Q292 845 505 721 L709 760 L754 617 L564 576 Q690 413 493 288 Q308 172 143 343 L283 400 Q368 324 458 416 L410 494 L227 494 L135 586 L242 623 L340 592 L359 665 Z"),
 # i — narrow upright forked pendant with thin lower split
 (600,"M290 861 L466 743 L414 611 Q537 480 419 342 L304 197 L301 358 Q365 475 340 555 L226 350 L129 398 L237 605 L153 757 Z"),
 # o — skewed square seal, asymmetrical double counter
 (805,"M120 637 L270 813 L630 768 L686 367 L445 212 L165 350 Z M284 688 L256 489 L368 440 L399 659 Z M455 636 L432 428 L530 370 L576 511 L556 626 Z"),
 # u — open high asymmetric pedestal
 (805,"M121 765 L326 814 Q257 665 301 511 Q341 422 472 464 Q555 508 544 644 L503 796 L701 679 L684 490 Q620 344 480 341 L466 216 L322 253 L349 351 Q176 389 144 487 Z"),
 # b — heavy angular descending hammer, counter and hollow lower spur
 (800,"M115 815 L295 740 L295 637 Q396 725 574 674 L690 544 L654 398 L487 360 L436 207 L289 236 L345 425 L221 458 L162 326 L105 390 Z M385 587 L341 497 L476 470 L552 529 L511 589 Z"),
 # d — two asymmetric crossing hooked crescents, sculptural center
 (805,"M68 473 Q92 717 378 811 L423 673 Q236 620 258 489 Q300 372 470 451 Q529 534 655 564 L730 461 Q645 405 603 326 Q469 198 227 266 Q105 318 68 473 Z M435 643 L612 796 L729 713 L545 538 L435 543 Z"),
 # f — long hooked crest and perforated vertical body
 (630,"M118 799 L450 810 L527 678 L319 663 L295 545 L462 579 L510 426 L327 336 L432 190 L276 216 L182 350 Q110 479 173 628 L104 672 Z M319 476 L286 402 L366 423 L393 492 Z"),
 # g — low wide winding ink-ribbon, broad and fine, no center dots
 (895,"M92 762 Q310 833 418 668 L523 517 Q566 464 653 527 L712 629 L810 563 Q795 390 663 316 Q524 250 398 421 L307 563 Q260 630 139 561 Z M124 408 L246 390 L339 264 L187 199 Z"),
 # h — high rectangular portal with angled upper arm and projecting sill
 (790,"M100 707 L254 819 L543 745 L675 801 L722 607 L554 530 L607 400 L733 337 L519 228 L421 380 L198 318 L136 458 L249 552 Z M320 673 L283 549 L435 509 L494 646 Z"),
 # k — cross of tapering scythe and right-hand enclosed cavity
 (810,"M119 741 L244 831 L367 656 L533 792 L681 728 L615 596 L489 525 L717 472 L635 280 L450 333 L326 512 L197 392 L169 220 L79 350 L180 557 Z M503 456 L545 388 L598 429 L546 487 Z"),
 # l — descending tall hook, open lower tail 
 (590,"M212 842 Q494 823 488 620 L388 380 Q365 307 428 256 L467 227 L333 177 Q197 245 248 446 L343 618 Q362 677 261 695 L117 666 Z"),
 # m — three stepped broad ridges, asymmetry rather than regular repeated bars
 (900,"M83 716 L312 822 L509 721 L773 752 L733 569 L543 569 L476 489 L696 371 L594 215 L356 349 L210 252 L115 385 L290 505 Z M312 682 L311 573 L397 543 L441 640 Z"),
 # n — central jagged hollow rune, top and base different
 (795,"M116 763 Q292 819 453 721 L646 814 L694 663 L546 582 L603 397 L522 219 L371 284 L401 445 L295 488 L208 289 L110 385 L213 602 Z M287 655 L310 576 L428 583 L380 654 Z"),
 # p — wide suspended bowl, one diagonal ascending leg 
 (820,"M104 765 L287 823 Q507 847 691 713 L705 543 Q654 339 406 359 L341 214 L186 263 L285 448 Q127 486 104 765 Z M290 667 Q316 543 426 525 Q554 535 557 643 L414 710 Z"),
 # r — two-direction branching oblique brush with sharp tip 
 (815,"M112 798 L307 728 L404 579 L592 666 L714 610 L518 453 L602 276 L496 212 L347 406 L235 340 L121 475 L247 550 Z M364 702 L444 820 L523 733 L449 675 Z"),
 # s — angular chain with two connected cairns and contrasting narrow neck
 (840,"M111 694 L267 819 L450 762 L491 628 L618 700 L741 563 L665 365 L477 254 L331 342 L393 480 L260 433 L113 523 Z M257 703 L233 619 L322 572 L370 680 Z M543 548 L491 472 L520 399 L605 479 Z"),
 # t — high canopy and slim offset descending blade
 (830,"M96 709 Q272 818 492 780 L701 823 L668 669 L469 622 Q342 575 384 467 L540 325 L471 209 L309 290 Q177 419 266 584 L137 561 Z M538 580 L733 528 L650 394 L544 459 Z"),
 # v — asymmetric split like growing stone reeds
 (750,"M99 753 L271 816 L536 749 L650 590 L548 418 L643 319 L485 207 L361 407 L173 454 L104 586 Z M275 679 L228 567 L351 511 L464 592 L412 663 Z"),
 # y — tall flowing twisted hanging mass, square cap
 (620,"M158 803 L496 803 L513 663 L364 602 Q216 514 323 406 L470 311 L391 185 L174 354 Q95 492 212 617 L139 647 Z"),
 # z — squat two-part hooked zig, fine edge at the right
 (880,"M120 769 L378 826 L606 757 L727 594 L569 442 L683 277 L517 197 L389 354 L254 283 L98 451 L245 532 Z M310 683 L285 599 L419 560 L522 646 L436 700 Z"),
 # sh — triad loops sharing one broad spine, dark outer shape
 (880,"M103 685 L225 817 L473 760 L611 818 L744 675 L698 456 L524 384 L533 229 L381 205 L333 387 L124 466 Z M242 673 L264 538 L356 486 L386 642 Z M484 665 L474 510 L570 482 L602 613 Z"),
 # th — single high open arc, independent hanging diagonal counter-cut
 (805,"M112 667 L293 825 L525 792 L703 630 L625 512 L492 654 L322 639 L233 508 L291 386 L481 368 L515 225 L266 226 Q127 276 112 472 Z M425 558 L566 504 L482 433 L365 480 Z"),
 # kh — chiselled vertical open eye, two side prongs
 (710,"M340 839 L536 770 L610 601 L473 449 L620 330 L537 216 L342 372 L227 249 L113 343 L255 491 L146 633 Z M347 690 L297 587 L361 520 L464 608 L438 689 Z"),
 # ch — broad horizontal hooked script with serrated interior edge
 (925,"M92 698 Q253 813 510 794 L811 671 L718 519 L530 624 L410 548 L635 472 L802 369 L675 212 L560 357 L340 395 L133 283 L91 478 L249 532 Z"),
 # separator — a carved wedge, not a dot
 (520,"M84 533 L252 672 L418 531 L263 398 Z M251 578 L188 531 L261 470 L315 530 Z"),
 # æ — high two-headed vessel with side opening, outline strong at small size
 (835,"M126 785 L342 709 L475 820 L665 757 L712 550 L618 406 L457 435 L420 261 L290 217 L298 480 Q122 521 126 785 Z M268 655 Q241 590 327 567 L377 628 L345 673 Z M504 695 L460 566 L550 513 L588 591 L576 670 Z"),
 # ø — round lower ring under lean tall pointed spine, not rotated o 
 (720,"M341 834 L506 744 L477 614 Q635 611 666 428 Q659 223 453 190 Q217 185 160 352 Q123 495 267 584 L244 711 Z M339 443 Q270 329 422 305 Q560 333 533 422 Q508 494 433 481 Z"),
 # ə — angled low cup with thin rise and curved hook 
 (865,"M88 603 L237 778 L369 709 Q252 557 394 478 L554 454 L554 641 L751 734 L733 526 Q732 296 544 247 Q293 223 162 394 Z M401 773 L543 804 L611 741 L503 674 Z"),
 # ɯ — inverted pointed vessel and long sweeping base, broad lower weight
 (840,"M101 684 L228 807 L407 697 L582 813 L716 692 L640 506 L478 420 L532 342 L730 362 L694 212 L343 248 L234 421 L133 474 Z M298 635 L271 544 L406 484 L479 582 L406 641 Z"),
 # ŋ — sinuous lower spiral joined to narrow branching upper spear
 (710,"M152 801 L349 839 L435 718 L571 783 L589 610 L484 525 Q625 420 543 259 Q407 167 233 247 L306 361 Q407 303 417 394 L341 472 L180 385 L115 530 L269 637 Z M302 712 L276 628 L366 582 L407 668 Z"),
 # ɬ — wide horizontal geometric shard enclosing angled keyhole
 (895,"M91 677 L321 817 L484 709 L765 775 L800 597 L623 527 L741 402 L580 207 L429 348 L226 284 L115 449 L263 560 Z M431 606 L346 527 L457 449 L551 535 L510 607 Z"),
]
def main():
    base=Path(__file__).resolve().parents[1]/'docs'/'font'
    f=TTFont(base/'nevra-script.ttf')
    cmap=f.getBestCmap()
    assert len(DESIGNS)==32
    for i,(advance,path) in enumerate(DESIGNS):
        name=cmap[0xE100+i]
        pen=TTGlyphPen(None)
        # Quadratic conversion keeps normal TrueType outlines, safe for Android/browser rendering.
        parse_path(path,Cu2QuPen(pen,max_err=1.2,reverse_direction=False))
        g=pen.glyph();g.recalcBounds(f['glyf'])
        f['glyf'][name]=g
        f['hmtx'].metrics[name]=(advance,round((advance-(g.xMax-g.xMin))/2))
    f.save(base/'nevra-script.ttf')
    f.flavor='woff'
    f.save(base/'nevra-script.woff')

if __name__=='__main__':
    main()
