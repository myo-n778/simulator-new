/* Reading the real circuit and the independent practice problems use the
   same six ranges, divisions, units and pointer angles. No responses are stored. */
(function(root){
  "use strict";
  const D=root.MeterDraw, M=root.MeterModel;
  const $=id=>document.getElementById(id);
  const instrument=id=>id==="M"?"電流計":"電圧計";
  const rowName=pin=>D.rows[Number(pin[1])-1];
  const round=n=>String(+n.toFixed(6));

  // Give all three sockets in each block of three. Standalone questions
  // deliberately land on a fine tick, even for high ranges such as 300 V.
  function example(id,previous) {
    const count=D.divisions(id);
    const range=previous ? Number(previous.socket[1])%3+1 : id==="M"?2:3;
    const socket=id+range;
    let ticks=previous ? 1+Math.floor(Math.random()*(count-1)) : id==="M"?32:18;
    if(previous && ticks===previous.ticks) ticks=ticks%(count-1)+1;
    return {socket,ticks,reading:M.jackValue(socket)*ticks/count};
  }
  function inputNumber(text) {
    const s=text.trim().normalize("NFKC");
    return /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(s) && s.length<=12 ? Number(s) : null;
  }

  root.MeterReading=({measurement,mask,showMark,clearMark})=>{
    const dialog=$("scaleView"), answer=$("answer"), dial=$("bigDial");
    const options=[...$("rowChoices").querySelectorAll("button")];
    const samples={};
    let id, drill, testLive, quiz, socket, reading, choice, solved;
    const max=()=>M.jackValue(socket), step=()=>max()/D.divisions(id);
    function feedback(status,title,detail="") {
      $("readFeedback").dataset.status=status;
      $("judge").textContent=title;
      $("readReason").textContent=detail;
    }
    function paint() {
      const highlight=quiz ? solved?socket:choice : $("showValues").checked?socket:null;
      dial.innerHTML=D.enlarged(id,socket,reading,highlight,quiz && !solved);
      for(const button of options) {
        button.disabled=solved;
        button.setAttribute("aria-pressed",String((solved?socket:choice)===id+button.dataset.row));
      }
      const number=reading==null?null:reading/max()*D.divisions(id);
      const position=number==null?"":"針は左端から "+round(Math.round(number*10)/10)+" 目盛りの位置です。";
      dial.setAttribute("aria-label",$("scaleCaption").textContent+(quiz && !solved?
        "外側、中央、内側の順に、右端は "+M.values[M.types[id]].map(v=>D.fmt(id,v)).join("、")+"。"+position:
        solved?$("judge").textContent:$("scaleNote").textContent));
    }
    function display() {
      clearMark();
      if(drill && !samples[id]) samples[id]=example(id);
      ({socket,reading}=drill?samples[id]:measurement(id));
      const canRead=!!socket && Number.isFinite(reading);
      const guided=$("showValues").checked && !testLive && !drill;
      quiz=canRead && !guided;
      choice=null; solved=false;
      answer.value="";
      answer.disabled=true;
      $("answerUnit").textContent="";
      $("checkAnswer").disabled=false;
      $("reveal").disabled=false;
      $("newProblem").textContent=drill?"次の問題 →":"もう一度";
      $("readQuiz").hidden=!quiz;
      $("tryReading").hidden=quiz;
      $("tryReading").textContent=canRead?"この針で練習":"練習問題を解く";
      $("showM").setAttribute("aria-pressed",String(id==="M"));
      $("showV").setAttribute("aria-pressed",String(id==="V"));
      $("scaleTitle").textContent=instrument(id)+(drill?"の目盛り練習":"の目盛り");
      dialog.dataset.quiz=String(quiz);
      mask(drill || testLive);
      const limit=socket?D.fmt(id,max()):"";
      const caption=$("scaleCaption"), note=$("scaleNote");
      if(quiz) {
        caption.textContent=(drill?"練習問題":"この回路")+"　−端子 "+limit;
        const between=!drill && Math.abs(reading/step()-Math.round(reading/step()))>1e-6;
        note.classList.toggle("estimate",between);
        note.textContent=between?"針が線の間にあるときは、最小目盛りの 1/10 まで見積もります。":
          "文字盤か下のボタンで段を選びます。";
        feedback("","−端子の数字と、各段の右端を見比べよう。");
      } else if(!socket) {
        caption.textContent="使う−端子を選びましょう。";
        note.textContent=guided?"外側から順に、"+M.values[M.types[id]].map(v=>D.fmt(id,v)).join("、")+" の端子用です。":
          "配線台で計器の＋端子と−端子をつなぎ、スイッチを入れます。";
      } else {
        caption.textContent=limit+" 端子"+(guided?"　"+rowName(socket)+"の目盛りを読みます。":"");
        note.textContent=(guided?"最小目盛は "+D.amount(id,step(),max())+" です。":"")+
          (canRead?"この回路の計算値は "+D.amount(id,reading,max())+" です。"+
           (reading>0 && reading<step()?" 針の振れは1目盛り未満です。":""):
           "配線を確かめてスイッチを入れると針が動きます。");
      }
      paint();
    }
    function select(token) {
      if(!quiz||solved||token[0]!==id||!M.negative(token))return;
      if(choice!==token) answer.value="";
      choice=token;
      $("answerUnit").textContent=D.unit(id,M.jackValue(choice));
      answer.disabled=false;
      feedback("",rowName(choice)+"を選びました。","目盛りの間隔と単位を確かめよう。");
      paint();
    }
    function finish(correct) {
      solved=true;
      const full=max(), tick=step(), value=D.amount(id,reading,full);
      const tickCount=reading/tick;
      const onTick=Math.abs(tickCount-Math.round(tickCount))<1e-6;
      const size=D.amount(id,tick,full);
      const context=D.fmt(id,full)+" ÷ "+D.divisions(id)+" ＝ "+size+"（1目盛り）";
      const reason=onTick?size+" × "+Math.round(tickCount)+" ＝ "+value:
        "約 "+round(Math.round(tickCount*10)/10)+" 目盛り。回路の計算値は "+value+" です。";
      const estimate=onTick?value:"約 "+D.amount(id,Math.round(tickCount*10)*tick/10,full);
      const small=tickCount>0 && tickCount<1 && socket[1]!=="3"?
        "\n振れが1目盛り未満です。測定範囲を超えない、より小さい端子で比べてみよう。":"";
      feedback(correct?"good":"solution",(correct?"正解！ ":"答え　")+rowName(socket)+"・"+estimate,context+"\n"+reason+small);
      $("answerUnit").textContent=D.unit(id,full);
      if(!correct) answer.value="";
      answer.disabled=true;
      $("checkAnswer").disabled=true;
      $("reveal").disabled=true;
      paint();
      $("newProblem").focus({preventScroll:true});
      if(correct) showMark(dial);
    }
    $("readQuiz").onsubmit=e=>{
      e.preventDefault();
      if(!quiz||solved)return;
      if(!choice) return feedback("retry","先に読む段を選びましょう。");
      if(choice!==socket) return feedback("retry","もう一度、段を選ぼう。",
        rowName(choice)+"の右端は "+D.fmt(id,M.jackValue(choice))+" です。つないだ−端子の値と同じですか？");
      const number=inputNumber(answer.value);
      if(number===null) return feedback("retry","段は合っています。","針の示す値を数字で入力してください。単位は不要です。");
      const value=number/D.scale(id,max()), ticks=reading/step();
      const between=Math.abs(ticks-Math.round(ticks))>1e-6;
      // Do not mistake an over-range answer or an adjacent mark for a valid estimate.
      const tolerance=between?step()/10:0;
      if(value<=max()+1e-10 && Math.abs(reading-value)<=tolerance+1e-9) finish(true);
      else feedback("retry","段は正解です。値をもう一度。","1目盛りは "+D.amount(id,step(),max())+" です。針の手前の数字からもう一度数えましょう。");
    };
    options.forEach(b=>b.onclick=()=>select(id+b.dataset.row));
    dial.onclick=e=>{
      if(e.target.dataset.pickScale) select(e.target.dataset.pickScale);
    };
    $("reveal").onclick=()=>{ if(quiz&&!solved)finish(false); };
    $("newProblem").onclick=()=>{
      if(drill) samples[id]=example(id,samples[id]);
      display();
      options[0].focus({preventScroll:true});
    };
    $("tryReading").onclick=()=>{
      if(socket && Number.isFinite(reading)) testLive=true;
      else drill=true;
      display();
    };
    for(const token of ["M","V"]) $("show"+token).onclick=()=>{
      if(token!==id) {id=token;display();}
    };
    $("closeDial").onclick=()=>dialog.close();
    dialog.addEventListener("close",()=>{
      if(dialog.open)return;
      clearMark();
      mask(false);
      answer.value="";
      dial.replaceChildren();
      dial.removeAttribute("aria-label");
      $("scaleCaption").textContent=$("scaleNote").textContent="";
      feedback("","");
    });
    return {open(which,exercise){
      id=which; drill=exercise; testLive=false;
      display();
      dialog.showModal();
      dialog.scrollTop=0;
    }};
  };
})(globalThis);
