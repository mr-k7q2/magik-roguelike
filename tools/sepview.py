import sys, cv2, numpy as np; sys.path.insert(0, sys.argv[1]); from seps import COL, ROW
img = cv2.imread(sys.argv[2]); sh = sys.argv[3]; x0,x1,y0,y1 = map(int, sys.argv[4:8])
if sh == 'player': img = img[300:1000]
K = 1600/(x1-x0); c = cv2.resize(img[y0:y1,x0:x1], None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC)
for x in range((x0+49)//50*50, x1, 50):
    X = int((x-x0)*K); cv2.line(c,(X,0),(X,c.shape[0]),(190,190,190),1); cv2.putText(c,str(x),(X+2,12),0,.42,(160,0,0),1)
for y in range((y0+49)//50*50, y1, 50):
    Y = int((y-y0)*K); cv2.line(c,(0,Y),(c.shape[1],Y),(190,190,190),1); cv2.putText(c,str(y),(2,Y-2),0,.42,(160,0,0),1)
for r in COL[sh]:
    for l in r: cv2.polylines(c,[np.array([[(x-x0)*K,(y-y0)*K] for y,x in l],np.int32)],False,(255,0,255),2)
for l in ROW.get(sh,[]): cv2.polylines(c,[np.array([[(x-x0)*K,(y-y0)*K] for x,y in l],np.int32)],False,(255,0,255),2)
cv2.imwrite(sys.argv[8], c, [1,85])
