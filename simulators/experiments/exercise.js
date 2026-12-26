// Show the givens that a class needs to solve each problem. Keep the unknown
// out of the controls until a solution has been requested or checked.
(() => {
  'use strict';
  const {fmt,abs,max}=Lab;
  const hidden={W09:'c',W16:'l',W21:'D',W26:'R',E18:'r' };
  const extra={
    M01:'出発位置を原点とします。',M03:'上向きを正とします。',M04:'底面は10 cm四方、高さは20 cmです。',
    M14:'0、3、6 mの位置での力を順に指定し、その間を直線で結びます。',
    M19:'糸は伸びず、球の大きさと摩擦は無視します。',M24:'水の密度は1.00 g/cm³、容器の底面積は100 cm²です。',
    M25:'小さい振幅で考えます。',M26:'一様な中実球で、初めは回転していません。',M27:'外側の半径は8 cmです。',
    T01:'水の比熱は4.2 J/(g·K)です。',T02:'氷の比熱は2.1 J/(g·K)、融解熱は334 J/gです。',T03:'初めの圧力は100 kPaです。',
    T04:'水の比熱は4.2 J/(g·K)です。',T08:'放射定数は5.67×10⁻⁸ W/(m²·K⁴)です。',
    T09:'R = 8.314 J/(mol·K) とします。',T11:'単原子分子では Cᵥ = 3R/2、二原子分子では Cᵥ = 5R/2 とします。',
    T12:'単原子分子では γ = 5/3、二原子分子では γ = 7/5 とします。',T13:'単原子分子の理想気体です。',T14:'可逆機関を仮定します。',
    T16:'容器の体積は1 m³です。',T19:'初温は20 ℃です。',
    W04:'閉端が1つ、開口端が1つの管です。',W12:'目の高さは頭頂から12 cm下です。',W13:'空気の屈折率は1とします。',W15:'レンズ間の距離は無視します。',
    W18:'空気の屈折率は1とします。',W23:'入射光は自然光です。初めと最後の偏光板は直交しています。',
    E16:'電熱線から水への熱の移動だけを考えます。水の比熱は4.2 J/(g·K)です。',E19:'抵抗線の全長は100 cmです。',
    E23:'下の数値は角度の符号を含みます。',A17:'ウィーンの変位定数は2.898×10⁶ nm·Kです。',A19:'水素の基底状態は −13.6 eVです。',A20:'半減期は5730年とします。'
  };
  const gravity=new Set('M03 M04 M09 M10 M12 M15 M19 M21 M25 M26 M28 M30 T04 W07 E22 A02'.split(' '));
  // Zero-based indices of observed readings, in addition to adjustable inputs.
  const show={
    M03:[1],M04:[0,1],M05:[0],M07:[0,1],M08:[0],M10:[1],M11:[0],M12:[0],
    M16:[3],M17:[0],M20:[0],M23:[1],M27:[0],
    T01:[1],T07:[0,1],T09:[0,1],T11:[3],T13:[2],T14:[0],T15:[1],T16:[7],T17:[4],T19:[4],T20:[0,1],
    W03:[0],W07:[0,4],W09:[0,1],W11:[0,1],W16:[1,2],W17:[0,1],W19:[0],W21:[0],W26:[0],
    E01:[0],E02:[0,1],E03:[0],E04:[1],E05:[0],E07:[0,1],E08:[0],E11:[0,1],
    E16:[0],E17:[0,1],E18:[0,1],E19:[3],E20:[2],E22:[1],E23:[0],E27:[0,2],E29:[0],E31:[1],E34:[3],
    A02:[0],A04:[0],A08:[4],A10:[0],A11:[1,2],A12:[0,2],A14:[0,1],A15:[0,1],A16:[0,1],A21:[0,1],A22:[0]
  };
  const explain=(id,m,s)=>{
    const data=m.v.concat(m.extra||[]),items=[];
    if(extra[id])items.push(extra[id]);
    if(gravity.has(id))items.push('g = 9.8 m/s²');
    const keys=show[id]||[];
    for(const i of keys){
      const row=data[i];
      if(!row||i===Lab.defs[id].task[1]||!Number.isFinite(row[1]))continue;
      const [name,v,unit='',digits=2]=row;
      items.push(name+' '+fmt(v,max(6,digits))+(unit?' '+unit:''))
    }
    if(id==='E18'&&s.p===1)items.push('別の負荷での測定　電流 '+fmt(s.E/(s.r+5),6)+' A、端子電圧 '+fmt(s.E*5/(s.r+5),6)+' V。');
    return items
  };
  const exact = new Set(['A14','E07','E08','E10']);
  function acceptable(input,value,id){
    if(!Number.isFinite(input)||!Number.isFinite(value))return false;
    if(exact.has(id))return abs(input-value)<=1e-8;
    const actual=id!=='T18'&&abs(value)<1e-10?0:value;
    if(!actual)return input===0;
    if(input===0||Math.sign(input)!==Math.sign(actual))return false;
    // Accept a correctly rounded 2- or 3-significant-figure result even near a decade.
    return abs(input-actual)<=abs(actual)*.012||[2,3].some(n=>input===+actual.toPrecision(n));
  }
  Lab.exercise={hidden,explain,exact,acceptable}
})();
