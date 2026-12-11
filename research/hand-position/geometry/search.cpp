#include <algorithm>
#include <cmath>
#include <vector>
#include <numeric>

namespace {
float dot(const float* directions, int i, float x, float y) {
    return directions[2*i]*x + directions[2*i+1]*y;
}
float quantile(std::vector<float>& v, float fraction) {
    std::sort(v.begin(),v.end());
    float value=(v.size()-1)*fraction;
    int lo=static_cast<int>(value), hi=std::min(lo+1,static_cast<int>(v.size())-1);
    return v[lo]+(value-lo)*(v[hi]-v[lo]);
}
}

extern "C" int choose_wires(int n, const float* mid, const float* direction,
    const float* length, int na, const float* all_mid, const float* all_direction,
    const float* all_length, int* result) {
    std::vector<float> tolerances(n), positions(n);
    for(int i=0;i<n;++i) tolerances[i]=std::clamp(length[i]*.26f,4.f,12.f);
    std::vector<int> parallel, picks, ordered, best;
    std::vector<float> distances, copy, sizes;
    double best_score=0.;
    for(int j=0;j<n;++j){
        const float x=mid[j*2], y=mid[j*2+1], vx=direction[2*j], vy=direction[2*j+1];
        parallel.clear();
        for(int m=0;m<n;++m) if(std::abs(dot(direction,m,vx,vy))>.985f) parallel.push_back(m);
        for(int k:parallel){
            if(k<=j) continue;
            float dx=mid[2*k]-x, dy=mid[2*k+1]-y, l=std::sqrt(dx*dx+dy*dy);
            if(l<100 || l>850) continue;
            float ux=dx/l,uy=dy/l;
            if(std::abs(ux*vx+uy*vy)>.43f) continue;
            ordered.clear();
            for(int m:parallel){
                dx=mid[2*m]-x; dy=mid[2*m+1]-y;
                if(std::abs(-dx*uy+dy*ux)<tolerances[m]){
                   positions[m]=dx*ux+dy*uy;
                   ordered.push_back(m);
                }
            }
            if(ordered.size()<7) continue;
            std::sort(ordered.begin(),ordered.end(),[&](int a,int b){return positions[a]<positions[b];});
            picks.clear();
            for(size_t i=0;i<ordered.size();++i){
                int m=ordered[i];
                if(i==0||positions[m]-positions[ordered[i-1]]>4) picks.push_back(m);
                else if(length[m]>length[picks.back()]) picks.back()=m;
            }
            if(picks.size()<7)continue;
            distances.clear();
            float total_length=0;
            for(size_t i=0;i<picks.size();++i){
                total_length+=std::min(length[picks[i]],60.f);
                if(i>0) distances.push_back(positions[picks[i]]-positions[picks[i-1]]);
            }
            copy=distances;
            float typ=quantile(copy,.5f);
            if(typ<6||typ>75)continue;
            int good=0;
            for(float d:distances) if(d>typ*.38f && d<typ*2.8f) ++good;
            double rate=static_cast<double>(good)/distances.size();
            float xmin=positions[picks.front()], xmax=positions[picks.back()], span=xmax-xmin;
            double score=total_length*rate*rate*std::clamp(span/350.f,.3f,1.f);
            if(score<=best_score)continue;
            sizes.clear();
            for(int m:picks) sizes.push_back(length[m]);
            float width=quantile(sizes,.7f), string_len=0;
            for(int m=0;m<na;++m){
                dx=all_mid[2*m]-x;dy=all_mid[2*m+1]-y;
                float lon=dx*ux+dy*uy,across=-dx*uy+dy*ux;
                if(lon>xmin&&lon<xmax&&std::abs(across)<width*.42f&&std::abs(dot(all_direction,m,ux,uy))>.990f) string_len+=all_length[m];
            }
            if(string_len<span*.85f)continue;
            best=picks;best_score=score;
        }
    }
    std::copy(best.begin(),best.end(),result);
    return static_cast<int>(best.size());
}
