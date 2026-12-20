// Push the Door / YINSU — an analytic product cinematography pass.
// Build: g++ -O3 -std=c++17 -ffast-math -fopenmp steel.cpp -o steel
// ./steel SHOT WIDTH HEIGHT FRAMES [SINGLE_FRAME] > out.rgb  (RGB24)
// Dimensions are millimetres. The assembly is a visual study, not a production drawing.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <vector>

using std::min; using std::max;
constexpr double pi=3.14159265358979323846;
struct V {
    double x=0,y=0,z=0;
    V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
    V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
    V operator*(double a)const{return {x*a,y*a,z*a};}
    V operator*(V a)const{return {x*a.x,y*a.y,z*a.z};}
    V& operator+=(V b){x+=b.x;y+=b.y;z+=b.z;return *this;}
};
inline double dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
inline double xy(V a,V b){return a.x*b.x+a.y*b.y;}
inline double sq(V a){return a.x*a.x+a.y*a.y;}
inline V unit(V v){return v*(1.0/sqrt(dot(v,v)));}
inline V polar(double a){return {cos(a),sin(a),0};}
inline double sat(double x){return min(1.,max(0.,x));}
inline double smooth(double x){x=sat(x);return x*x*(3-2*x);}
inline double ease(double a,double b,double x){return smooth((x-a)/(b-a));}
inline double mix(double a,double b,double f){return a+(b-a)*f;}
inline double glow(double x){return 1/(1+x*x);}
inline double band(double x,double r,double soft){return smooth((r+soft-fabs(x))/soft);}
inline double noise(uint32_t a){
    a^=a>>16; a*=0x7feb352du; a^=a>>15; a*=0x846ca68bu; a^=a>>16;
    return a*(1.0/4294967296.0);
}
inline double lineNoise(double x){
    int k=int(floor(x));
    return mix(noise(uint32_t(k)),noise(uint32_t(k+1)),smooth(x-k));
}
struct Lens {
    V eye,right,up,aim,radial,box;
    double height,dist,az,el;
};
struct Fastener { V o,facets[6]; double lift,turn; };
struct Scene {
    int shot,count;
    double t,bearing,sweep,scale;
    Lens c;
    Fastener f[8];
    V balls[14];
    Scene(int id,double time):shot(id),count(id==1?6:8),t(time),bearing(0){
        double a=0,e=0,h=0,d=0;
        double w=0.28*t+0.72*smooth(t);
        V target{};
        if(id==0){
            // Macro pass across a chamfer and the starboard bolt circle.
            a=-0.72+0.75*w; e=0.37+0.26*w;
            h=18.5+10.2*w; d=94+18*w; target={44+6*w,-12+26*w,6.35};
        }else if(id==1){
            double s=1-pow(1-t,2.25);
            a=-0.58+1.03*w; e=0.305+0.48*s;
            h=mix(34,125,s); d=mix(143,320,s);
            target={32*(1-s),-8*(1-s),5-11*s};
        }else if(id==2){
            a=-1.44+1.96*w; e=0.61+0.53*sin(pi*(0.12+0.81*t));
            h=(120*sin(e)+14*cos(e))*1.32;
            d=332+26*cos(t*pi); target={0,0,-6.0};
        }else{
            a=-1.27+1.16*w; e=0.415+0.47*w;
            bearing=41*(1-ease(0.07,0.62,t));
            double lift=31*(1-ease(0.36,0.88,t));
            double lo=-60*sin(e)-8*cos(e);
            double hi=max(52*sin(e)+(14.6+lift)*cos(e),25*sin(e)+(bearing+7)*cos(e));
            h=(hi-lo)*1.325;d=405-62*w;
            target={0,0,(hi+lo)*0.5-3.6};
        }
        V r=polar(a),v=r*cos(e)+V{0,0,sin(e)};
        c={target+v*d,polar(a+pi*0.5),V{0,0,cos(e)}-r*sin(e),target,r,
           V{0,0,sin(e)}-r*cos(e),h,d,a,e};
        sweep=(id==0?0.18:0.50)*sin(3.69*t-1.48);
        scale=(id==0?81.:148.);
        for(int i=0;i<count;i++){
            auto& b=f[i]; b.o=polar(i*(2*pi/count))*45;
            double q=ease(0.32+0.013*i,0.79+0.012*i,t);
            b.lift=31*(1-q); b.turn=0.37*i-9.1*q;
            for(int j=0;j<6;j++)b.facets[j]=polar(b.turn+j*(pi/3));
        }
        for(int j=0;j<14;j++)balls[j]=polar(j*(pi/7)+0.31*w)*17.5+V{0,0,bearing+2.0};
    }
};
// Rays are parameterized by z. Cameras stay in the upper half space.
struct Ray {
    V p,s,v;
    double ss,invss,len;
    Ray(V eye,V view):v(unit(view)){
        s=view*(1/view.z); p=eye-s*eye.z; ss=sq(s);
        invss=1/max(ss,1e-15); len=sqrt(ss);
    }
    V at(double z)const{return p+s*z;}
    bool clips(V o,double radius,double z0,double z1)const{
        V a=p-o;
        double det=a.x*s.y-a.y*s.x;
        if(fabs(det)>len*radius)return false;
        double z=-xy(a,s)*invss;
        if(z>=z0 && z<=z1 && ss>1e-12)return true;
        return sq(a+s*min(z1,max(z,z0)))<=radius*radius;
    }
};
enum Finish {NONE, FACE, EDGE, SIDE, WALL, SLEEVE, STEEL, RACE, BALL, CAGE, THREAD, CAP, SOCKET};
struct Hit {
    double z=-1e6;
    V n,local;
    Finish mat=NONE;
    double ao=1;
};
// Intersect a truncated cone. The chosen root also culls backfaces.
// Retaining both roots is unnecessary for a given oriented segment.
inline void wall(const Ray&r, Hit&h,V o,double z0,double z1,double r0,double r1,
                 int side,Finish mat,double ao=1){
    if(h.z>=z1)return;
    V p=r.at(z0)-o;
    double k=(r1-r0)/(z1-z0),a=r.ss-k*k;
    double b=xy(r.s,p)-k*r0,c=sq(p)-r0*r0,det=b*b-a*c;
    if(det<=0)return;
    double root=side*sqrt(det);
    double f=(b*root>0)?-c/(b+root):((root-b)/(fabs(a)<1e-15?1e-15:a));
    double z=z0+f;
    if(f<0||z>z1||z<=h.z)return;
    V loc=p+r.s*f;
    double inv=1/(r0+k*f);
    V n=V{loc.x*inv,loc.y*inv,-k}*(side/sqrt(1+k*k));
    if(mat==WALL || mat==SLEEVE)ao*=0.15+0.77*smooth((z-z0)/(z1-z0));
    h={z,n,loc,mat,ao};
}
inline void cylinder(const Ray&r,Hit&h,V o,double z0,double z1,double R,double bevel,Finish mat,double ao=1){
    wall(r,h,o,z1-bevel,z1,R,R-bevel,1,EDGE,ao);
    wall(r,h,o,z0+bevel,z1-bevel,R,R,1,mat,ao);
    wall(r,h,o,z0,z0+bevel,R-bevel,R,1,EDGE,ao*0.7);
}
inline void bore(const Ray&r,Hit&h,V o,double z0,double z1,double R,double bevel,Finish mat,double ao=1){
    wall(r,h,o,z1-bevel,z1,R,R+bevel,-1,EDGE,ao);
    wall(r,h,o,z0+bevel,z1-bevel,R,R,-1,mat,ao);
    wall(r,h,o,z0,z0+bevel,R+bevel,R,-1,EDGE,ao*0.48);
}
inline void annulus(const Ray&r,Hit&h,V o,double z0,double z1,double ri,double ro,double bevel,Finish mat,double ao=1){
    if(z1<=h.z)return;
    V p=r.at(z1)-o;
    if(sq(p)<=(ro-bevel)*(ro-bevel)&&sq(p)>=(ri+bevel)*(ri+bevel)){
        h={z1,{0,0,1},p,mat,ao};return;
    }
    cylinder(r,h,o,z0,z1,ro,bevel,STEEL,ao);
    bore(r,h,o,z0,z1,ri,bevel,SLEEVE,ao);
}
inline void plate(const Scene&sc,const Ray&r,Hit&h){
    V u=r.at(7);double rad=sq(u);
    if(rad>=26*26&&rad<=59*59){
        double near2=1e6;int k=0;
        if(sc.shot==3 || (rad>32*32&&rad<58*58))
          for(int i=0;i<sc.count;i++){
            double d=sq(u-sc.f[i].o);
            if(d<near2){near2=d;k=i;}
          }
        if(near2>=4.72*4.72){
            double ao=1;
            if(sc.shot==3){
                auto& b=sc.f[k];double d=sqrt(near2);
                ao*=1-0.76*glow(max(0.,d-6.95)*0.68)*glow(b.lift*0.23);
                double l=sqrt(sq(u-b.o-V{.18,-.13,0}*(b.lift+4)));
                ao*=1-0.51*glow(max(0.,l-4)*0.29)*glow(0.036*b.lift);
                double l2=sqrt(rad);
                ao*=1-0.54*glow((l2-25)*0.47)*glow(sc.bearing*0.09);
            }
            h={7,{0,0,1},u,FACE,ao};return;
        }
        bore(r,h,sc.f[k].o,-7,7,4,0.72,WALL,0.82);return;
    }
    cylinder(r,h,{},-7,7,60,1,SIDE);
    if(rad<26*26 || (rad>59*59 && h.mat==NONE))
        bore(r,h,{},-7,7,25,1,SLEEVE);
}

inline void bearing(const Scene&sc,const Ray&r,Hit&h){
    double z=sc.bearing;
    if(!r.clips({},25,z-6.8,z+6.8))return;
    annulus(r,h,{},z-6.8,z+6.8,20.78,24.95,0.43,RACE);
    annulus(r,h,{},z-6.8,z+6.8,10.0,14.22,0.48,RACE);
    if(h.z>z+5.3)return;
    annulus(r,h,{},z-4,z-1.21,14.18,20.8,0.12,CAGE,0.34);
    double inv=1/(r.ss+1);
    for(auto b:sc.balls){
        V p=r.p-b;
        double zm=-dot(p,r.s)*inv;
        V close=p+r.s*zm;
        double d=3.25*3.25-dot(close,close);
        if(d>0){
            double at=zm+sqrt(d*inv);
            if(at<=h.z)continue;
            V n=(r.at(at)-b)*(1/3.25);
            h={at,n,r.at(at)-b,BALL,0.27+0.72*smooth(n.z+0.13)};
        }
    }
}
inline void screw(const Fastener&b,const Ray&r,Hit&h){
    double z=b.lift+7.0,top=z+7.4;
    if(top<=h.z||!r.clips(b.o,7.16,z-17.6,top))return;
    V p=r.at(top)-b.o;
    if(sq(p)<5.88*5.88){
        double m=-1e9;V near{};
        for(V n:b.facets){
            double a=xy(p,n);if(a>m){m=a;near=n;}
        }
        if(m>3.07)h={top,{0,0,1},p,CAP,0.85};
        else if(m>2.92)h={top,unit(V{0,0,1}-near),p,EDGE,0.67};
        else {
            double depth=3.6;V N={0,0,1};bool side=false;
            for(V n:b.facets){
                double g=-xy(n,r.s);
                if(g>0 && 2.92-xy(n,p)<depth*g){
                    N=n*(-1);depth=(2.92-xy(n,p))/g;side=true;
                }
            }
            if(top-depth>h.z)h={top-depth,N,p,SOCKET,side?0.42-0.08*depth:0.05};
        }
        return;
    }
    cylinder(r,h,b.o,z+0.87,top,6.38,0.50,CAP,0.8);
    annulus(r,h,b.o,z,z+0.88,3.89,7.15,0.16,STEEL,0.84);
    if(h.z>=z+1)return;
    cylinder(r,h,b.o,z-17.6,z+1,3.7,0.42,THREAD,0.63);
}
inline V room(const Scene&sc,V p,V n,V v,bool edge,double rough){
    // A moving strip-lit studio reflected by the machined surfaces.
    const auto&c=sc.c;
    V R=n*(2*dot(n,v))-v;
    double f=dot(R,c.box),u=xy(R,c.right)+xy(p,c.right)/sc.scale;
    double w=dot(R,V{c.radial.x*sin(c.el),c.radial.y*sin(c.el),cos(c.el)})
             +(xy(p,c.radial)*sin(c.el)+p.z*cos(c.el))/sc.scale;
    double x=u+0.37*w-sc.sweep;
    const V cold{0.71,0.86,1.},ice{0.94,0.975,1.},orange{1.,0.215,0.037};
    V env{0.018,0.022,0.03};
    double face=ease(0.46,0.85,f);
    double blur=rough+0.005;
    if(face>0){
        double broad=band(x,0.09,0.25+rough*1.5);
        double st=band(x+0.101,0.012,blur+0.038);
        double fill=glow((u+0.39+sc.sweep*0.42)*5.5);
        double mask=ease(-0.68,-0.55,w)*(1-0.8*ease(0.22,0.49,w));
        double warm=band(u-0.42+0.23*w+sc.sweep*0.44,0.006,0.025+blur);
        env+=cold*((0.063+0.28*fill+0.75*broad*mask)*face);
        env+=ice*((1.54*st+0.13*glow(x*13))*mask*face);
        env+=orange*((1.06*warm+0.095*glow((x-0.36)*6.5))*face);
    }
    double b=xy(R,c.radial),s=xy(R,c.right);
    // Dark flags divide the high, low and side softboxes.
    double top=band(R.z-0.89,0.04,0.035+blur);
    double left=band(s+0.80+0.08*sc.sweep,0.045,0.065+blur);
    double amber=band(s-0.74+0.16*sc.sweep,0.016,0.026+blur);
    double key=band(s+0.26-0.7*sc.sweep,0.044,0.20+blur);
    double edgeLight=ease(-0.95,-0.1,b);
    double flank=1-0.92*face;
    env+=cold*((0.58*key+0.54*left+0.038)*flank+top*0.43);
    env+=ice*((1.92*band(s+0.48+0.11*sc.sweep,0.01,0.04+blur)
                 +1.4*band(s-0.082,0.006,0.033+blur))*flank*edgeLight);
    env+=orange*((1.9*amber+0.11*glow((s-0.7)*5))*flank);
    if(edge){
        // Grazing bevels catch the overhead practical and a long rim reflection.
        env+=cold*(0.12+0.73*glow((R.z-0.04)*5.0));
        env+=ice*(1.2*band(w-0.4,0.035,0.066));
        env+=orange*(2.75*band(b-0.14+sc.sweep*0.3,0.026,0.07));
    }
    return env;
}
inline V radiance(const Scene&sc,const Ray&r,double px,double py,double random){
    Hit h;
    if(r.clips({},60,-7,7))plate(sc,r,h);
    if(sc.shot==3){
        bearing(sc,r,h);
        for(int i=0;i<8;i++)screw(sc.f[i],r,h);
    }
    if(h.mat==NONE){
        // Backlit haze. No floor: the part is suspended in a dark optical bench.
        double back=glow((px+0.35+sc.sweep*.42)*2.9)*glow((py-.22)*4.1);
        double orange=glow((px-.52)*5.7)*glow((py+.1)*7.0);
        return V{.003,.004,.006}+V{.016,.030,.047}*back+V{.025,.005,.0006}*orange;
    }
    V n=h.n,p=r.at(h.z),q=h.local;
    double radius=sqrt(sq(q)),ao=h.ao;
    double k=1.0,rough=0.015,shine=1;
    double lathe=0,scar=0;
    if(h.mat==FACE || h.mat==RACE || h.mat==STEEL || (h.mat==CAP&&n.z>.9)){
        double a=lineNoise(radius*(sc.shot==0?9.5:3.83)+83.)-.5;
        double d=lineNoise(radius*0.96)-.5;
        double fine=lineNoise(radius*(sc.shot==0?13.67:5.26)+1041)-.5;
        lathe=0.165*a+0.059*d+0.075*fine;
        double bump=0.021*a+0.008*fine;
        if(h.mat==FACE){
            rough=.036;
            // Two recessed concentric witness marks with polished shoulders.
            double line=min(fabs(radius-30.3),fabs(radius-55.6));
            double s=sc.shot==0?0.082:0.13;
            scar=0.78*band(line,0.05,s);
            bump+=band(line-0.191,0.015,s)*0.085;
            double pair=band(radius-31.29,0.04,s);
            scar=max(scar,0.37*pair);
            // The narrow raised land around the shaft has a different finish.
            if(radius<30.26){k=0.66;rough=0.022;}
            if(radius>55.6){k=0.86;rough=0.016;}
        }else if(h.mat==RACE){rough=.006;k=1.44;lathe*=0.3;}
        else {rough=.016;k=.78;}
        n=unit(n+V{q.x,q.y,0}*(bump/max(0.1,radius)));
    }else if(h.mat==SIDE){
        lathe=.125*(lineNoise((h.z+10)*4.86)-.5);
        double line=fabs(h.z+2.74);
        scar=.82*band(line,0.13,0.062);
        n=unit(n+V{0,0,0.008*sin(17*h.z)+0.18*band(line-.28,0.03,.06)});
        k=.86;
    }else if(h.mat==CAP){
        double knurl=.5+.5*cos(84*atan2(q.y,q.x));
        k=.46+.29*knurl;
        n=unit(n+V{-n.y,n.x,0}*((knurl-.5)*.18));
    }else if(h.mat==THREAD){
        double a=2*pi*h.z/1.25-atan2(q.y,q.x);
        n=unit(n+V{0,0,0.86*sin(a)});
        k=.74+.24*cos(a);
    }else if(h.mat==SLEEVE || h.mat==WALL){
        double groove=.5+.5*cos(19*h.z);
        lathe=.065*groove;k=h.mat==WALL?.39:.65;
        rough=.026;
    }else if(h.mat==EDGE){k=1.32;rough=.006;shine=1.1;}
    else if(h.mat==SOCKET){k=.28;}
    else if(h.mat==CAGE){k=.12;}
    else if(h.mat==BALL){k=1.6;rough=.004;}
    V hdr=room(sc,p,n,r.v,h.mat==EDGE,rough);
    double fres=1-sat(dot(n,r.v));fres*=fres;fres*=fres;
    double gain=k*ao*(1+lathe+.04*(random-.5))*(1-scar);
    V metal=V{.825,.845,.87}*(1-fres)+V{1,1,1}*fres;
    return (hdr*metal*shine+V{.009,.011,.013})*gain;
}

struct Image {
    int w,h;
    std::vector<V> a;
    Image(int width,int height):w(width),h(height),a(size_t(w)*h){}
    V& operator()(int x,int y){return a[size_t(y)*w+x];}
    V clamped(int x,int y)const{
        return a[size_t(min(h-1,max(0,y)))*w+min(w-1,max(0,x))];
    }
    V bilerp(double x,double y)const{
        int i=int(floor(x)),j=int(floor(y));x-=i;y-=j;
        return (clamped(i,j)*(1-x)+clamped(i+1,j)*x)*(1-y)
              +(clamped(i,j+1)*(1-x)+clamped(i+1,j+1)*x)*y;
    }
    void reduce(Image&dst,bool threshold)const{
        for(int y=0;y<dst.h;y++)for(int x=0;x<dst.w;x++){
            V s{};
            for(int v=0;v<4;v++)for(int u=0;u<4;u++){
                V c=clamped(4*x+u,4*y+v);
                if(threshold)c=c*ease(.34,1.26,max({c.x,c.y,c.z}));
                s+=c;
            }
            dst(x,y)=s*(1./16.);
        }
    }
    void blur(){
        std::vector<V> temp(a.size());
        for(int pass=0;pass<2;pass++){
            int dx=pass==0,dy=1-dx;
            for(int y=0;y<h;y++)for(int x=0;x<w;x++){
                V s=clamped(x,y)*.227028;
                for(int i=1;i<=4;i++){
                    constexpr double weights[5]={0,.1945946,.1216216,.054054,.016216};
                    s+=(clamped(x+dx*i,y+dy*i)+clamped(x-dx*i,y-dy*i))*weights[i];
                }
                temp[size_t(y)*w+x]=s;
            }
            a.swap(temp);
        }
    }
};
inline uint8_t film(double x,double grain){
    x*=0.96;
    double y=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);
    return uint8_t(min(255.,max(0.,255.*sqrt(sat(y))+grain+.5)));
}
static bool frame(const Scene& sc,Image&img,Image&halation,Image&wide,std::vector<uint8_t>&out,int frameIndex,int spp){
    int w=img.w,h=img.h;
    auto& cam=sc.c;
    V axis=cam.eye-cam.aim;
    constexpr double xs[4]={.375,.875,.125,.625},ys[4]={.125,.375,.625,.875};
    #pragma omp parallel for schedule(dynamic,8)
    for(int y=0;y<h;y++){
        for(int x=0;x<w;x++){
            V sum{};
            for(int i=0;i<spp;i++){
                double dx=spp==4?xs[i]:(spp==2?(i ? .75 : .25):.5);
                double dy=spp==4?ys[i]:(spp==2?(i ? .32 : .68):.5);
                double u=(x+dx-w*.5)/h,v=(h*.5-y-dy)/h;
                double distortion=1+0.015*(u*u+v*v);
                V view=axis-(cam.right*u+cam.up*v)*(cam.height*distortion);
                Ray ray(cam.eye,view);
                sum+=radiance(sc,ray,u,v,noise(unsigned(y*w+x)+i*0x123abcdU));
            }
            img(x,y)=sum*(1./spp);
        }
    }
    img.reduce(halation,true);
    halation.blur();halation.reduce(wide,false);wide.blur();
    #pragma omp parallel for schedule(static)
    for(int y=0;y<h;y++){
        for(int x=0;x<w;x++){
            int i=y*w+x;
            double u=(x+.5-w*.5)/h,v=(y+.5-h*.5)/h,d=u*u+v*v;
            V c=img(x,y);
            if(sc.shot==0){
                double b=ease(.12,.52,fabs(v+.17*u));
                if(b>0.001){
                    V near=(img.clamped(x-1,y)+img.clamped(x+1,y)+img.clamped(x,y-1)+img.clamped(x,y+1))*.25;
                    V far=(img.clamped(x+2,y+2)+img.clamped(x-2,y+2)+img.clamped(x-2,y-2)+img.clamped(x+2,y-2))*.25;
                    c=c*(1-.82*b)+near*(.58*b)+far*(.24*b);
                }
            }
            c+=halation.bilerp((x+.5)*.25-.5,(y+.5)*.25-.5)*.085;
            c+=wide.bilerp((x+.5)*.0625-.5,(y+.5)*.0625-.5)*.095;
            c=c*(1-.47*sat(d));
            double grain=(noise(uint32_t(i)+uint32_t(frameIndex)*0x919451U)-.5)*2.25;
            out[3*i]=film(c.x,grain);
            out[3*i+1]=film(c.y,grain);
            out[3*i+2]=film(c.z,grain);
        }
    }
    return fwrite(out.data(),1,out.size(),stdout)==out.size();
}
int main(int argc,char**argv){
    if(argc!=5&&argc!=6){
        fprintf(stderr,"steel SHOT WIDTH HEIGHT FRAMES [SINGLE_FRAME]\n");return 2;
    }
    int shot=atoi(argv[1]),w=atoi(argv[2]),h=atoi(argv[3]),n=atoi(argv[4]);
    int start=argc==6?atoi(argv[5]):0,end=argc==6?start+1:n;
    if(shot<0||shot>3||w<8||h<8||w>8192||h>8192||n<1||start<0||start>=n)return 2;
    int spp=2;
    if(auto p=std::getenv("STEEL_SPP")){int v=atoi(p);if(v==1||v==4)spp=v;}
    Image img(w,h),small((w+3)/4,(h+3)/4),wide((w+15)/16,(h+15)/16);
    std::vector<uint8_t> out(3*size_t(w)*h);
    for(int i=start;i<end;i++){
        Scene sc(shot,n==1 ? .5 : double(i)/(n-1));
        if(!frame(sc,img,small,wide,out,i,spp))return 1;
    }
    return fflush(stdout)==0?0:1;
}
