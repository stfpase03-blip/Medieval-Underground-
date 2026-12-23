# Ritter neu verputzen: geschlossene Oberfläche, echte Beine unter dem Rock, saubere Gewichte. Waffenknecht: nur Gewichte.
import sys,numpy as np,trimesh,fast_simplification as fs
from scipy import ndimage as nd,sparse as sp
from scipy.spatial import cKDTree as KD
from skimage.measure import marching_cubes
from glb import *
R='/home/claude/work/basis/';OUT='/home/claude/medieval-underground-/assets/models/'
def samp(P,I,d):
    a,b,c=P[I[:,0]],P[I[:,1]],P[I[:,2]];ar=np.linalg.norm(np.cross(b-a,c-a),axis=1)/2;n=np.ceil(ar/d**2*1.6).astype(int)+1;k=np.repeat(np.arange(len(I)),n);r=np.random.default_rng(1).random((len(k),2));s=r.sum(1)>1;r[s]=1-r[s]
    return np.concatenate([P[np.unique(I)],a[k]+r[:,:1]*(b-a)[k]+r[:,1:]*(c-a)[k]])
def rohr(a,b,ra,rb,d=.0025):
    D=b-a;L=np.linalg.norm(D);D=D/L;X=np.cross(D,[0,0,1.]);X/=np.linalg.norm(X);Y=np.cross(D,X);out=[]
    for t in np.arange(-1,L+.0001,d) if False else np.arange(0,L,d):
        r=ra+(rb-ra)*t/L;k=np.arange(0,2*np.pi,d/r);out.append(a+D*t+r*(np.cos(k)[:,None]*X+np.sin(k)[:,None]*Y))
    for p,r in((a,ra),(b,rb)):
        n=int(12.6*r*r/d**2);i=np.arange(n)+.5;ph=np.arccos(1-2*i/n);th=np.pi*(1+5**.5)*i;out.append(p+r*np.c_[np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)])
    return np.concatenate(out)
def lap(n,I):
    e=np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]);e=np.concatenate([e,e[:,::-1]]);A=sp.csr_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n));A.data[:]=1;return sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
def seg(p,a,q,lo=0,hi=1):
    d=q-a;t=((p-a)@d)/(d@d);return np.linalg.norm(p-a-np.clip(t,lo,hi)[:,None]*d,axis=1),t
def gewichte(m,P,I,W,weich):
    b,nm=m.bone,m.names;ix=nm.index;W=W.copy()
    st=lambda v,a,c:np.clip((v-a)/(c-a),0,1)**2*(3-2*np.clip((v-a)/(c-a),0,1))
    for S in['Left','Right']:
        s=1 if S=='Left' else -1;A,E,H=b[S+'Arm'],b[S+'ForeArm'],b[S+'Hand'];d1,t1=seg(P,A,E);d2,_=seg(P,E,H,0,1.9);d=np.minimum(d1,d2)
        # Arm nur, was wirklich um die Armachse liegt; oben über der Achsel weicher Übergang zur Schulter
        fern=(P[:,0]*s>.335)|((((P-E)@(H-E))/((H-E)@(H-E))>.75)&(d<.16));arm=np.where(fern,1.,1-st(d,.092,.125));cols=[ix(S+k) for k in('Arm','ForeArm','Hand')];w=W[:,cols].sum(1)
        oben=st(P[:,1],1.36,1.46);ziel=np.minimum(w,np.maximum(arm,oben*w));tief=(d<.09)&(P[:,1]<1.34)&(P[:,0]*s>.235)|fern;
        f=np.where(w>1e-6,ziel/np.maximum(w,1e-6),0);rest=w-ziel;W[:,cols]*=f[:,None]
        # was wegfällt, gehört zum Rumpf (nach Höhe) bzw. zur Schulter
        W[:,ix(S+'Shoulder')]+=rest*oben
        y=P[:,1];r2=rest*(1-oben);ys=[b['Hips'][1],b['Spine02'][1],b['Spine01'][1],b['Spine'][1]];cc=[ix(k) for k in('Hips','Spine02','Spine01','Spine')]
        u=np.interp(y,ys,[0,1,2,3]);lo=np.floor(u).astype(int).clip(0,2);fr=u-lo;ar=np.arange(len(P));np.add.at(W,(ar,np.array(cc)[lo]),r2*(1-fr));np.add.at(W,(ar,np.array(cc)[lo+1]),r2*fr)
        # reiner Unterarm und Hand: nichts vom Rumpf
        if tief.any():
            a=W[np.ix_(tief,cols)];su=a.sum(1,keepdims=True);W[tief]=0;W[np.ix_(tief,cols)]=np.where(su>1e-3,a/np.maximum(su,1e-3),[[0,1,0]])
    W/=W.sum(1,keepdims=True);L=lap(len(P),I)
    for _ in range(weich):W=.5*W+.5*(L@W)
    return W
def schreiben(m,P,N,U,I,W,pf):
    k=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,k,1);w/=w.sum(1,keepdims=True);w8=np.round(w*255).astype(int);w8[:,0]+=255-w8.sum(1)
    n=len(P);D=np.zeros((n,32),np.uint8);D[:,0:12]=P.astype('<f4').view(np.uint8).reshape(n,12);D[:,12:16]=k;D[:,16:19]=np.round(N*127).astype(np.int8).view(np.uint8);D[:,20:24]=np.round(U.clip(0,1)*65535).astype('<u2').view(np.uint8).reshape(n,4);D[:,24:28]=w8
    g=json.loads(json.dumps(m.g));p=g['meshes'][0]['primitives'][0];A=p['attributes'];bv=g['bufferViews'];iv=g['accessors'][p['indices']]['bufferView'];vv=g['accessors'][A['POSITION']]['bufferView']
    Ib=I.astype('<u2' if n<65535 else '<u4').tobytes();Ib+=b'\0'*(-len(Ib)%4);out=b'';rest=[(i,v) for i,v in enumerate(bv) if i not in(iv,vv)]
    for i,v in rest:
        x=m.B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']];out+=b'\0'*(-len(out)%4);v['byteOffset']=len(out);out+=x
    out+=b'\0'*(-len(out)%4);bv[iv].update(byteOffset=len(out),byteLength=I.size*(2 if n<65535 else 4));out+=Ib;bv[vv].update(byteOffset=len(out),byteLength=n*32,byteStride=32);out+=D.tobytes()
    g['accessors'][p['indices']].update(componentType=5123 if n<65535 else 5125,count=int(I.size),byteOffset=0)
    for a,(o,t,ty,nz) in{'POSITION':(0,5126,'VEC3',0),'JOINTS_0':(12,5121,'VEC4',0),'NORMAL':(16,5120,'VEC3',1),'TEXCOORD_0':(20,5123,'VEC2',1),'WEIGHTS_0':(24,5121,'VEC4',1)}.items():
        q=g['accessors'][A[a]];q.clear();q.update(bufferView=vv,byteOffset=o,componentType=t,type=ty,count=n);
        if nz:q['normalized']=True
    q=g['accessors'][A['POSITION']];q['min']=P.astype(np.float32).min(0).tolist();q['max']=P.astype(np.float32).max(0).tolist()
    for a in g['accessors']:
        if a['bufferView']==iv:a.pop('min',0);a.pop('max',0)
    g['buffers']=[{'byteLength':len(out)}];js=json.dumps(g,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
    open(pf,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(out))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(out),0x004E4942)+out);print(pf,n,'Punkte',len(I),'Dreiecke',len(js)+len(out)+28,'Bytes')
def glatt(P,I,L,n,f=.5,g=-.53,maske=1):
    for _ in range(n):P=P+f*maske*(L@P-P);P=P+g*maske*(L@P-P)
    return P
def kreis(p,r0,r1,rng):
    best=(0,None)
    for _ in range(500):
        a,b,c=p[rng.choice(len(p),3,False)];M=2*np.array([b-a,c-a]);
        if abs(np.linalg.det(M))<1e-6:continue
        o=np.linalg.solve(M,[b@b-a@a,c@c-a@a]);R=np.linalg.norm(a-o)
        if not r0<R<r1:continue
        d=np.linalg.norm(p-o,axis=1);k=(abs(d-R)<.005).sum()-1.5*(d<R-.012).sum()*0
        if k>best[0]:best=(k,(o[0],o[1],R))
    return best[1]
def beine(P,I,stoff):
    # Querschnitte der heilen Außenseite messen, daraus geschlossene Beine formen
    X=samp(P,I[~stoff],.003);rng=np.random.default_rng(3);A={}
    for s in(1,-1):
        ys=np.arange(.26,.785,.02);z=[]
        for y in ys:
            q=(abs(X[:,1]-y)<.008)&(X[:,0]*s>.03)&(X[:,0]*s<.3);z.append(kreis(X[q][:,[0,2]],.04,.115,rng) or (np.nan,)*3)
        z=np.array(z);ok=~np.isnan(z[:,0]);z=np.stack([np.interp(ys,ys[ok],nd.median_filter(z[ok,k],5)) for k in range(3)],1);z=nd.gaussian_filter1d(z,1.6,axis=0,mode='nearest');A[s]=(ys,z);print('Bein',s,(z[::4]*100).round(1).tolist())
    return A
def ritter():
    q=G('../dl/k/knight.glb');m=G(R+'knight.glb');b=m.bone;P,I=q.P,q.I;h,r,t=.003,.0075,.0045
    c=P[I].mean(1);stoff=m.U[KD(m.P).query(c)[1],0]>.3;A=beine(P,I,stoff);mitte=np.abs(c[:,0])<.31;y=c[:,1];weg=mitte&(y>.60)&(y<1.0);roh=[];rock=[]
    for sg,(ys,z) in A.items():
        cx=lambda y,k:np.interp(y,ys,z[:,k]);d=np.hypot(c[:,0]-cx(y,0),c[:,2]-cx(y,1));weg|=mitte&(y>.262)&(y<=.60)
        Y=np.arange(.250,.97,.0025);an=np.arange(0,2*np.pi,.022);rr=np.minimum(cx(Y,2),.094)*np.interp(Y,[.250,.275,.31,.60],[.95,.99,1.,1.])*np.interp(Y,[.70,.80,.92],[1.,.90,.74])
        # Kniekachel: runde Wölbung mit klarer Kante oben und unten
        kn=np.exp(-((Y-.535)/.055)**4);vor=np.clip(np.sin(an),0,1)**1.5
        zx=cx(Y,0)*np.interp(Y,[.78,.95],[1,.86]);RR=rr[:,None]+kn[:,None]*(.007+.014*vor*np.exp(-((Y-.535)/.035)**2)[:,None])
        roh.append(np.stack([zx[:,None]+RR*np.cos(an),np.repeat(Y[:,None],len(an),1),cx(Y,1)[:,None]+RR*np.sin(an)],-1).reshape(-1,3))
        for e in(0,-1):
            q=np.stack(np.meshgrid(np.arange(-.12,.12,.0025),np.arange(-.12,.12,.0025)),-1).reshape(-1,2);q=q[np.hypot(*q.T)<rr[e]];roh.append(np.c_[q[:,0]+zx[e],np.full(len(q),Y[e]),q[:,1]+cx(Y[e],1)])
    q=(abs(P[:,1]-1.05)<.012)&(abs(P[:,0])<.27);xa,xb=np.percentile(P[q,0],[1,99]);za,zb=np.percentile(P[q,2],[1,99]);C=np.array([(xa+xb)/2,(za+zb)/2]);a0,b0=(xb-xa)/2,(zb-za)/2;print('Taille',C,a0,b0)
    def ring(y0,y1,g0,g1,ziel,falten=0,saum=0,bauch=0):
        an=np.arange(0,2*np.pi,.009);u=np.arange(0,1.0001,.0022/abs(y0-y1));g=(g0+(g1-g0)*u+bauch*np.sin(np.pi*u))[:,None];w=1+falten*(u[:,None]**1.5)*np.sin(an*9+.6)
        rx=(a0+g)*w;rz=(b0+g)*w;ziel.append(np.stack([C[0]+rx*np.cos(an),y0+(y1-y0)*u[:,None]+saum*np.cos(2*an)*u[:,None],C[1]+rz*np.sin(an)],-1).reshape(-1,3))
    # Hüftplatten in zwei Lagen, darunter der Rock
    ring(1.055,.965,-.008,.020,roh,bauch=.006);ring(.985,.885,.004,.040,roh,bauch=.007);ring(.95,.725,.018,.058,rock,falten=.030,saum=-.008,bauch=.004)
    for yy in(.99,):
        q=np.stack(np.meshgrid(np.arange(-.3,.3,.0025),np.arange(-.3,.3,.0025)),-1).reshape(-1,2);q=q[(q[:,0]/a0)**2+(q[:,1]/b0)**2<1];roh.append(np.c_[q[:,0]+C[0],np.full(len(q),yy),q[:,1]+C[1]])
    S=[samp(P,I[~weg],.0016)]+roh+[rohr(b['Hips']+[-.05,-.12,-.02],b['Hips']+[.07,-.12,-.02],.085,.085)];stoffP=np.concatenate(rock);festP=np.concatenate(roh);S+=rock
    S=np.concatenate(S);o=S.min(0)-.03;n=np.ceil((S.max(0)+.03-o)/h).astype(int);v=np.zeros(n,bool);v[tuple(((S-o)/h).round().astype(int).T)]=1
    band=nd.binary_dilation(v,iterations=5);ij=np.argwhere(band);d=np.full(n,.05,np.float32);T1=KD(S);d[tuple(ij.T)]=T1.query(ij*h+o,workers=2)[0]
    lab,_=nd.label(d>r);aus=lab==lab[0,0,0];f=np.where(aus|nd.binary_dilation(aus),d-r,-.01).astype(np.float32);f[(~aus)&(d>r)]=-.01
    V,J,_,_=marching_cubes(f,0,spacing=(h,)*3);V=V+o;print('Hülle',len(V));T2=KD(samp(V,J,.0016))
    ij=np.argwhere(nd.binary_dilation(np.abs(f)<.006,iterations=4));e=np.where(f>0,.03,-.03).astype(np.float32);dd=T2.query(ij*h+o,workers=2)[0];k=tuple(ij.T);e[k]=np.where(f[k]>0,dd,-dd)
    e=nd.gaussian_filter(e,.6);V,J,_,_=marching_cubes(e,-(r-t),spacing=(h,)*3);V=V+o;J=J[:,::-1] if False else J
    M=trimesh.Trimesh(V,J,process=True);cs=M.split(only_watertight=False);M=max(cs,key=lambda x:len(x.faces));print('Teile',sorted(len(x.faces) for x in cs)[-4:]);assert sorted([0]+[len(x.faces) for x in cs])[-2]<20000,'loses Teil';
    if M.volume<0:M.invert()
    V,J=np.array(M.vertices),np.array(M.faces);print('Körper',len(V),len(cs),M.is_watertight);L=lap(len(V),J);kopf=np.clip((V[:,1:2]-1.56)/.04,0,1);V=glatt(V,J,L,14,maske=1-.65*kopf);y=V[:,1:2];bl=np.clip((y-.98)/.05,0,1)*np.clip((1.53-y)/.04,0,1)*np.clip((.36-np.abs(V[:,:1]))/.05,0,1)+np.clip((y-.24)/.03,0,1)*np.clip((.36-y)/.04,0,1)
    for _ in range(55):V=V+.6*bl*(L@V-V)
    dicht=V.copy();dk=KD(dicht)
    V,J=fs.simplify(V.astype(np.float32),J.astype(np.int32),target_count=46000,agg=3);M=trimesh.Trimesh(V,J,process=True);V,J=np.array(M.vertices,float),np.array(M.faces)
    ab,wo=dk.query(V);aus_=ab>.0035;print('abgewichen',aus_.sum(),V[aus_][:6].round(2).tolist());V[aus_]=dicht[wo[aus_]]
    # Einzelne umgeklappte Dreiecke der Vereinfachung ausbügeln
    for lauf in range(12):
        fn=trimesh.Trimesh(V,J,process=False).face_normals;ad=trimesh.Trimesh(V,J,process=False).face_adjacency;c0=np.einsum('ij,ij->i',fn[ad[:,0]],fn[ad[:,1]]);bad=ad[c0<-.2].ravel();vb=np.unique(J[bad])
        print('umgeklappt',len(bad),V[vb].mean(0).round(2) if len(vb) else '');
        if not len(vb):break
        L=lap(len(V),J);mk=np.zeros((len(V),1));mk[vb]=1;mk=np.minimum(1,mk+L@mk*2)
        for _ in range(4):V=V+.7*mk*(L@V-V)
    M=trimesh.Trimesh(V,J,process=False);N=np.array(M.vertex_normals)
    L=lap(len(V),J);dd,kk=KD(m.P).query(V,k=6);g=1/np.maximum(dd,.001)**2;g/=g.sum(1,keepdims=True);U=(m.U[kk]*g[...,None]).sum(1);W=(m.W[kk]*g[...,None]).sum(1)
    neu=(V[:,1]<1.0)&(V[:,1]>.30)&(np.abs(V[:,0])<.33);nah=neu&(V[:,1]>.6);ds,_=KD(stoffP).query(V);df,_=KD(festP).query(V);U[:,0]=np.where(nah&(ds<df),1.,0.);U[neu,1]=np.where(ds<df,.52,.60)[neu]
    for _ in range(1):U[:,0]=.5*U[:,0]+.5*(L@U[:,0])
    for _ in range(22):U[:,1]=.5*U[:,1]+.5*(L@U[:,1])
    U[~nah,0]=0
    # Beine: unterhalb des Rocks nur zum eigenen Bein, nichts übers Kreuz
    ix=m.names.index
    st=lambda v,a,c:np.clip((v-a)/(c-a),0,1)**2*(3-2*np.clip((v-a)/(c-a),0,1));y=V[:,1];links=st(V[:,0],-.07,.07);hart=(V[:,0]>0)*1.;rockv=U[:,0]>.5
    # Beine gehen ganz mit ihrem Knochen, der Rock schwingt nach unten hin immer mehr mit
    an=np.hypot((V[:,0]-C[0])/a0,(V[:,2]-C[1])/b0);aussen=nah&((rockv)|((an>.80)&(y>.86)));bein=neu&~aussen
    f=np.where(rockv,np.interp(y,[.72,.80,.88,.95],[.72,.60,.34,.10]),np.interp(y,[.88,.98,1.04],[.30,.06,0]))
    fs2=np.where(rockv,np.interp(y,[.72,.80,.88,.95],[1.,.97,.80,.35]),np.interp(y,[.87,.92,.98,1.04],[.68,.48,.16,0]));sw=st(np.abs(V[:,0]),.0,.115);f=f*(1-sw)+fs2*sw
    Wn=np.zeros_like(W);Wn[:,ix('LeftUpLeg')]=np.where(aussen,f*links,0);Wn[:,ix('RightUpLeg')]=np.where(aussen,f*(1-links),0);Wn[:,ix('Hips')]=np.where(aussen,1-f,0)
    hu=st(y,.86,.97);un=1-st(y,.488,.578)
    for s,h2 in(('Left',hart),('Right',1-hart)):Wn[bein,ix(s+'Leg')]=(h2*un)[bein];Wn[bein,ix(s+'UpLeg')]=(h2*(1-un)*(1-hu))[bein]
    Wn[bein,ix('Hips')]=hu[bein];u=np.where(neu,st(y,.30,.36),0)[:,None];u=np.where((neu&(y>.36))[:,None],1.,u);W=W*(1-u)+Wn*u
    for s,h2 in(('Left',1-hart),('Right',hart)):
        for k in('UpLeg','Leg','Foot','ToeBase'):
            q=(y<.6)&(h2>0);W[q,ix(('Right' if s=='Left' else 'Left')+k)]+=W[q,ix(s+k)];W[q,ix(s+k)]=0
    W=gewichte(m,V,J,W,3);schreiben(m,V,N,U,J,W,OUT+'knight.glb')
def knecht():
    m=G(R+'man-at-arms.glb');M=trimesh.Trimesh(m.P,m.I,process=False);_,inv=np.unique(m.P.round(5),axis=0,return_inverse=True);inv=inv.ravel();I2=inv[m.I];n=inv.max()+1;P2=np.zeros((n,3));P2[inv]=m.P;W2=np.zeros((n,24));W2[inv]=m.W
    W=gewichte(m,P2,I2,W2,6)[inv];schreiben(m,m.P,m.N,m.U,m.I,W,OUT+'man-at-arms.glb')
if __name__=='__main__':
    for a in sys.argv[1:]:globals()[a]()
