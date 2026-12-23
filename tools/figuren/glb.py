import json,struct,numpy as np
T={5126:np.float32,5123:np.uint16,5125:np.uint32,5121:np.uint8,5122:np.int16,5120:np.int8};K={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
    def __init__(s,p):
        b=open(p,'rb').read();l=struct.unpack('<I',b[12:16])[0];s.g=json.loads(b[20:20+l]);s.B=b[28+l:];p=s.g['meshes'][0]['primitives'][0];A=p['attributes']
        s.P=s.acc(A['POSITION']).astype(float);s.N=s.acc(A['NORMAL']);s.U=s.acc(A['TEXCOORD_0']);s.I=s.acc(p['indices']).astype(int).reshape(-1,3)
        sk=s.g['skins'][0];s.names=[s.g['nodes'][j]['name'] for j in sk['joints']];J=s.acc(A['JOINTS_0']).astype(int);W=s.acc(A['WEIGHTS_0']).astype(float);W/=W.sum(1,keepdims=True)
        s.W=np.zeros((len(s.P),len(s.names)));np.add.at(s.W,(np.arange(len(J))[:,None],J),W)
        M=s.acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1).astype(float);s.bone={n:np.linalg.inv(m)[:3,3] for n,m in zip(s.names,M)}
    def acc(s,i):
        a=s.g['accessors'][i];v=s.g['bufferViews'][a['bufferView']];t=T[a['componentType']];k=K[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride') or k*t().itemsize
        r=np.ndarray((a['count'],k),t,s.B,o,(st,t().itemsize)).copy()
        return np.maximum(r/float(np.iinfo(t).max),-1) if a.get('normalized') else r
