const pptxgen=require("pptxgenjs"), fs=require("fs");
const {applyTheme}=require(process.env.PPTX_SKILL+"/scripts/apply_theme.js");
const OUT=process.argv[2], HIST=process.argv[3];
const H={dk1:"1B2B34",lt1:"FFFFFF",dk2:"0B3C49",lt2:"EEF4F4",accent1:"0F7C80",accent2:"F2A541",accent3:"D9482B",accent4:"6C5B7B",accent5:"2F7D4F",accent6:"61727E",hlink:"0F7C80",folHlink:"6C5B7B"};
const THEME={name:"PAGP",headFontFace:"Cambria",bodyFontFace:"Calibri",colors:H};
const pres=new pptxgen(); pres.layout="LAYOUT_WIDE";
pres.title="Parallel Graph Processing using MPI and OpenMP"; pres.author="Ackshaya Keerthi G, Aishwarya V Shetty";
pres.theme={headFontFace:"Cambria",bodyFontFace:"Calibri"};
const K=pres.SchemeColor, S={dk1:K.text1,lt1:K.background1,dk2:K.text2,lt2:K.background2,a1:K.accent1,a2:K.accent2,a3:K.accent3,a4:K.accent4,a5:K.accent5,a6:K.accent6};
pres.defineSlideMaster({title:"COVER",background:{color:H.dk2},objects:[
 {placeholder:{options:{name:"title",type:"title",x:.8,y:1.15,w:11.7,h:1.55,fontSize:42,bold:true,color:S.lt1,align:"left",valign:"middle",margin:0},text:""}},
 {placeholder:{options:{name:"sub",type:"body",x:.8,y:2.85,w:10.5,h:.9,fontSize:20,color:S.lt2,margin:0,valign:"top"},text:""}}]});
pres.defineSlideMaster({title:"CONTENT",background:{color:H.lt1},objects:[
 {placeholder:{options:{name:"title",type:"title",x:.6,y:.35,w:12.13,h:.8,fontSize:32,bold:true,color:S.dk2,align:"left",valign:"middle",margin:0},text:""}},
 {text:{text:"PAGP Lab EL  ·  Parallel Graph Processing",options:{x:.6,y:7,w:8,h:.3,fontSize:10,color:S.a6,margin:0}}}],
 slideNumber:{x:12.13,y:7,w:.6,h:.3,fontSize:10,color:S.a6,align:"right"}});
let sec; const section=t=>{sec=t;pres.addSection({title:t});};
function slide(t,notes){const s=pres.addSlide({masterName:"CONTENT",sectionTitle:sec});s.addText(t,{placeholder:"title"});if(notes)s.addNotes(notes);return s;}
const txt=(s,t,x,y,w,h,o={})=>s.addText(t,{x,y,w,h,fontSize:16,color:S.dk1,margin:0,valign:"top",isTextBox:true,...o});
const box=(s,t,x,y,w,h,f,o={})=>s.addText(t,{shape:pres.shapes.ROUNDED_RECTANGLE,...(o.shape?{}:{rectRadius:.07}),x,y,w,h,fill:{color:f},align:"center",valign:"middle",fontSize:15,bold:true,color:S.lt1,margin:4,isTextBox:true,...o});
const panel=(s,x,y,w,h)=>s.addShape(pres.shapes.ROUNDED_RECTANGLE,{x,y,w,h,rectRadius:.08,fill:{color:S.lt2},objectName:"Panel"});
const ln=(s,x1,y1,x2,y2,e=true,both=false)=>{const rev=x2<x1,up=y2<y1;s.addShape(pres.shapes.LINE,{x:Math.min(x1,x2),y:Math.min(y1,y2),w:Math.abs(x2-x1),h:Math.abs(y2-y1),flipH:rev,flipV:up,objectName:"Connector",line:{color:S.dk2,width:2,...(e?{endArrowType:"triangle"}:{}),...(both?{beginArrowType:"triangle"}:{})}});};
const bullets=a=>a.map((t,i)=>({text:t,options:{bullet:{indent:16},breakLine:i<a.length-1,paraSpaceAfter:10}}));
function table(s,rows,x,y,w,colW,rowH,fs=15,o={}){
 s.addTable(rows.map((r,i)=>r.map((t,j)=>({text:t,options:i?{bold:j===0,color:S.dk1}:{bold:true,color:S.lt1,fill:{color:S.dk2}}}))),{x,y,w,colW,rowH,fontSize:fs,valign:"middle",border:{type:"solid",pt:.75,color:"C9D6D8"},margin:[.04,.1,.04,.1],...o});}
function side(s,head,a,x,y,w,h){panel(s,x,y,w,h);txt(s,head,x+.25,y+.2,w-.5,.4,{fontSize:20,bold:true,color:S.dk2});txt(s,bullets(a),x+.25,y+.75,w-.5,h-.9);}
const ct={catAxisLabelColor:H.dk1,valAxisLabelColor:H.dk1,catAxisLabelFontFace:"+mn-lt",valAxisLabelFontFace:"+mn-lt",catAxisLabelFontSize:13,valAxisLabelFontSize:13,valAxisTitleColor:H.dk1,catAxisTitleColor:H.dk1,valAxisTitleFontFace:"+mn-lt",catAxisTitleFontFace:"+mn-lt",valAxisTitleFontSize:13,catAxisTitleFontSize:13,legendFontFace:"+mn-lt",legendFontSize:13,legendColor:H.dk1,legendPos:"b",dataLabelFontFace:"+mn-lt",dataLabelFontSize:12,dataLabelColor:H.dk1,titleFontFace:"+mn-lt",titleFontSize:15,titleColor:H.dk1,valGridLine:{color:"D9E2E4",size:.75},catGridLine:{style:"none"},showTitle:true,showValAxisTitle:true,showCatAxisTitle:true};
const AC=[H.accent1,H.accent2,H.accent3,H.accent4,H.accent5], AL=["BFS","CC","SSSP","PageRank","BC"];

// 1
section("Problem statement");
{const s=pres.addSlide({masterName:"COVER",sectionTitle:sec});
 txt(s,"PAGP LAB EL",.8,.55,6,.45,{fontSize:18,bold:true,charSpacing:4,color:S.a2});
 s.addText("Parallel Graph Processing using Hybrid MPI and OpenMP",{placeholder:"title"});
 s.addText("Scaling five graph algorithms over the 101-million-edge Wikipedia link graph",{placeholder:"sub"});
 txt(s,"Team Members",.8,4.1,6,.4,{bold:true,color:S.a2});
 const h={bold:true,color:S.dk2,fill:{color:S.a2}},c={color:S.lt1,fill:{color:"14505F"}};
 s.addTable([["Sl. No.","Name","USN"],["1","Ackshaya Keerthi G","1RV23CS013"],["2","Aishwarya V Shetty","1RV23CS022"]].map((r,i)=>r.map(t=>({text:t,options:i?c:h}))),{x:.8,y:4.6,w:7.2,colW:[1.2,3.8,2.2],rowH:.5,fontSize:16,valign:"middle",border:{type:"solid",pt:1,color:H.dk2},margin:[0,.15,0,.15]});
 const n=[[10.3,4.3],[11.6,3.9],[12.3,5],[11,5.4],[9.7,5.7],[11.9,6.3],[10.6,6.6]];
 [[0,1],[1,2],[0,3],[3,2],[0,4],[3,5],[4,6],[3,6],[2,5]].forEach(([a,b])=>{const[p,q]=n[a],[u,v]=n[b];s.addShape(pres.shapes.LINE,{x:Math.min(p,u),y:Math.min(q,v),w:Math.abs(u-p),h:Math.abs(v-q),flipV:(u-p)*(v-q)<0,line:{color:"5A8D98",width:1.5}});});
 n.forEach(([x,y],i)=>{const d=i?.3:.42;s.addShape(pres.shapes.OVAL,{x:x-d/2,y:y-d/2,w:d,h:d,fill:{color:i?(i%2?S.a1:"5FB3B3"):S.a2}});});}
// 2
{const s=slide("Problem Statement","A graph with 101 million edges gives every algorithm a lot of work, and the work is irregular. We want to share it between threads and processes while still getting the same answer as a serial program.");
 panel(s,.6,1.4,5.6,5.3);
 txt(s,"The problem",.9,1.6,5,.4,{fontSize:20,bold:true,color:S.dk2});
 txt(s,"Web, social and knowledge graphs have millions of vertices and hundreds of millions of edges. Processing them on a single core is slow: ten PageRank iterations on our graph take 9.2 s on one thread.",.9,2.1,5,1.65);
 txt(s,"Process a very large graph in parallel, using MPI processes and OpenMP threads, so that the result stays correct and the run time falls as threads are added.",.9,3.85,5,1.35,{fontSize:17,bold:true,color:S.a1});
 [["4.2 M","vertices"],["101 M","edges"],["5","algorithms"]].forEach(([a,b],i)=>{txt(s,a,.9+i*1.7,5.45,1.6,.55,{fontSize:28,bold:true,color:S.a1});txt(s,b,.9+i*1.7,6.05,1.6,.35);});
 txt(s,"Why it needs parallel programming",6.7,1.6,6,.4,{fontSize:20,bold:true,color:S.dk2});
 [["Uneven work","A few vertices have up to 431,795 incoming links while most have under 100, so a plain static split overloads some threads."],["Shared updates","Several threads may update the same vertex at once. Atomic operations are needed to avoid races."],["Changing workload","The set of active vertices grows from one to two million and shrinks again within a single BFS."],["Why we chose it","One problem brings together threads, message passing, load balancing, synchronisation and scalability."]].forEach(([a,b],i)=>{const y=2.2+i*1.15;box(s,String(i+1),6.7,y+.03,.5,.5,S.a1,{shape:pres.shapes.OVAL,margin:0});txt(s,[{text:a,options:{bold:true,fontSize:17,color:S.dk2,breakLine:true}},{text:b,options:{fontSize:15}}],7.4,y,5.33,1.05);});}
// Literature review
section("Literature review");
{const s=slide("Literature Review","Common thread: all five papers deal with load balance, communication cost or using parallel hardware well, which are the same issues our MPI and OpenMP design handles. The survey gives the overall picture; Lin et al. and Gan look at partitioning; Cui et al. look at CPU and GPU clusters; Behera et al. look at programmability.");
 table(s,[["Title of paper","Authors","Publication details","Summary / key points"],
 ["TianheGraph: Topology-aware Graph Processing","X. Gan","ACM Trans. Architecture and Code Optimization, 22(3), pp. 1–24, 2025. DOI: 10.1145/3750450","Compresses the graph and partitions it to match the network layout, balancing load and cutting communication. Tested on up to 79,024 nodes."],
 ["Nezha: An Efficient Distributed Graph Processing System on Heterogeneous Hardware","P. Cui, H. Liu, D. Jiang, B. Tang, Y. Yuan","Proc. ACM on Management of Data, 3(1), pp. 1–27, 2025. DOI: 10.1145/3709707","Uses the CPU and GPU of every machine together, with fast RDMA messaging. Balances load both between and within machines."],
 ["Two-Dimensional Balanced Partitioning and Efficient Caching for Distributed Graph Analysis","S. Lin, R. Wang, Y. Li, Y. Xu, J. C. S. Lui","IEEE Trans. Parallel and Distributed Systems, 36(2), pp. 133–149, 2025. DOI: 10.1109/TPDS.2024.3501292","Balances vertices and edges together while reducing cut edges. Caching neighbour data lowers communication further."],
 ["A Survey of Distributed Graph Algorithms on Massive Graphs","L. Meng, Y. Shao, L. Yuan, L. Lai, P. Cheng, et al.","ACM Computing Surveys, 57(2), pp. 1–39, 2025. DOI: 10.1145/3694966","Identifies four main challenges: parallelism, load balance, communication overhead and bandwidth. Reviews solutions and trends."],
 ["StarPlat: A Versatile DSL for Graph Analytics","N. Behera, A. Kumar, E. Rajadurai T, S. Nitish, R. Pandian M, R. Nasre","Journal of Parallel and Distributed Computing, 194, art. 104967, 2024. DOI: 10.1016/j.jpdc.2024.104967","One high-level program generates OpenMP, MPI and CUDA code. Shown on PageRank, SSSP, BC and triangle counting."]],.6,1.3,12.13,[2.75,2.2,3.08,4.1],[.42,.98,.98,.98,.98,.98],14);}
// Research gap
{const s=slide("Research Gap and Base Paper Novelty","The table covers the gap the base paper set out to fill in 2016 and its answer to each part. The lower left is the gap we noticed across the recent papers on the previous slide. The base paper's 8.91 to 39.8 times result was measured on its authors' 8-node cluster; our own results come later and are separate.");
 table(s,[["Research gap","Novelty in the base paper: Gemini (Zhu et al., OSDI 2016)"],
 ["Scalability came first, node efficiency second","Computation-centric design: make each node efficient, then scale out"],
 ["Push–pull switching was used in shared memory","Sparse–dense signal–slot model brings push–pull to distributed systems"],
 ["Partitioning added overhead and broke up nearby data","Chunk-based partitioning keeps neighbouring vertices together"],
 ["Vertex index lookups were costly","Dual representation compresses the CSR and CSC vertex indices"],
 ["Work was uneven between nodes and between cores","Locality-aware chunking, NUMA-aware sub-partitions and work stealing"]],.6,1.35,12.13,[5.3,6.83],[.45,.55,.55,.55,.55,.55],16);
 panel(s,.6,4.85,7.5,1.85);txt(s,"Gap in recent work that we look at",.85,4.98,7,.4,{fontSize:18,bold:true,color:S.dk2});
 txt(s,"The papers reviewed mainly address clusters, GPUs, partitioning and programmability. We study how to divide work between MPI processes and OpenMP threads on one multicore machine.",.85,5.43,7,1.15);
 panel(s,8.35,4.85,4.38,1.85);txt(s,"8.9–39.8×",8.6,4.95,3.9,.65,{fontSize:34,bold:true,color:S.a1});
 txt(s,"faster than the best earlier distributed system, as reported by the base paper on 8 nodes",8.6,5.62,3.9,1,{fontSize:15});}
// 3
section("Methodology");
{const s=slide("Methodology: From Raw Graph to Results","Walk left to right. Steps 1 to 3 happen once when the graph is loaded. Step 4 is the parallel loop. Steps 5 and 6 check and measure the output.");
 const st=[["1  Prepare","Convert the Wikipedia link graph to a binary edge list, 8 bytes per edge"],["2  Partition","Split vertices into contiguous chunks with balanced edges, one per MPI process"],["3  Build","Store out-edges as CSR and in-edges as CSC in every process"],["4  Compute","Iterate in parallel over the active vertices, pushing or pulling updates"],["5  Validate","Compare each output with a separate serial program"],["6  Measure","Vary threads and processes; compute speedup and efficiency"]];
 st.forEach(([a,b],i)=>{const x=.6+i*2.056;box(s,a,x,1.55,1.75,.9,i===3?S.a3:S.a1,{fontSize:17});if(i<5)ln(s,x+1.77,2,x+2.04,2);txt(s,b,x,2.65,1.8,1.75,{fontSize:15});});
 panel(s,.6,4.55,12.13,2.15);txt(s,"How speed is measured",.9,4.75,6,.4,{fontSize:20,bold:true,color:S.dk2});
 [["Speedup","S = T(1 thread) ÷ T(p threads)"],["Efficiency","E = S ÷ p, as a percentage"],["Repeated runs","Mean of 15 timed runs per thread count, after warm-up"],["Timed region","Algorithm only; loading is reported separately"]].forEach(([a,b],i)=>txt(s,[{text:a,options:{bold:true,fontSize:17,color:S.a1,breakLine:true}},{text:b,options:{fontSize:15}}],.9+i*2.95,5.35,2.7,1.2));}
// 4
{const s=slide("Methodology: Two Levels of Parallelism","MPI gives each process its own memory and partition. Inside a process, OpenMP threads share that memory. This is the hybrid model.");
 [["MPI: between processes","Distributed memory",["Each process owns one partition of the graph","Vertex updates are sent with MPI_Send and MPI_Recv","Separate send and receive threads overlap communication with computation"],S.a4],["OpenMP: inside a process","Shared memory",["Threads share the graph and the vertex arrays","Each thread takes 64 vertices or messages at a time","A thread that finishes early steals chunks from others"],S.a1]].forEach(([a,b,c,f],i)=>{const x=.6+i*6.19;panel(s,x,1.4,5.94,2.85);box(s,a,x+.25,1.6,3.7,.5,f,{fontSize:17});txt(s,b,x+4.1,1.6,1.7,.5,{fontSize:15,valign:"middle",color:S.a6});txt(s,bullets(c),x+.25,2.3,5.45,1.85,{fontSize:15});});
 table(s,[["Parallel challenge","Technique used","Effect"],["Uneven work","Edge-balanced chunks and work stealing","Threads finish at about the same time"],["Race conditions","Atomic compare-and-swap, write-min, write-add","Safe updates without locking each vertex"],["Too many messages","Per-thread buffers, flushed in batches","Fewer, larger MPI sends"],["Combining results","OpenMP and MPI reductions","Global active count decides when to stop"]],.6,4.5,12.13,[2.8,5.1,4.23],.43,15);}
// 5
{const s=slide("Methodology: One Parallel Iteration","A small frontier pushes: only active vertices do work. A large frontier pulls: each destination scans its in-neighbours, and BFS can stop at the first active one. The threshold is 5 percent of all edges.");
 box(s,"Active vertices\n(frontier)",.6,3,1.9,1.1,S.dk2);ln(s,2.5,3.55,2.9,3.55);
 box(s,"active edges\n< |E| / 20 ?",2.9,2.75,2.5,1.6,S.a2,{shape:pres.shapes.DIAMOND,color:S.dk2,margin:0,fontSize:14});
 ln(s,4.15,2.75,4.15,2.1,false);ln(s,4.15,2.1,5.9,2.1);txt(s,"yes: small frontier",4.2,1.72,1.7,.3,{fontSize:14});
 ln(s,4.15,4.35,4.15,5,false);ln(s,4.15,5,5.9,5);txt(s,"no: large frontier",4.2,5.07,1.7,.3,{fontSize:14});
 const two=(a,b,y,f)=>box(s,[{text:a,options:{bold:true,fontSize:17,breakLine:true}},{text:b,options:{bold:false,fontSize:15}}],5.9,y,4,1.5,f,{margin:8});
 two("Push (sparse mode, CSR)","Active vertices send their value along out-edges; targets update with atomics",1.35,S.a1);two("Pull (dense mode, CSC)","Each vertex gathers values from its in-neighbours, then sends one combined update",4.25,S.a5);
 ln(s,9.9,2.1,11.5,2.1,false);ln(s,11.5,2.1,11.5,2.9);ln(s,9.9,5,11.5,5,false);ln(s,11.5,5,11.5,4.2);
 box(s,"Build next frontier and count it",10.5,2.9,2.23,1.3,S.dk2);
 ln(s,12.4,4.2,12.4,6.1,false);ln(s,12.4,6.1,1.55,6.1,false);ln(s,1.55,6.1,1.55,4.1);
 txt(s,"repeat until no vertex is active (PageRank: 10 iterations)",3,6.2,7.5,.35,{fontSize:15,align:"center"});}
// 6
section("Implementation");
{const lab=["0","1–9","10–99","100–999","1k–9.9k","10k+"],bin=d=>d===0?0:Math.min(5,Math.floor(Math.log10(d)+1e-12)+1),v={in:[0,0,0,0,0,0],out:[0,0,0,0,0,0]};
 fs.readFileSync(HIST,"utf8").trim().split(/\r?\n/).slice(1).forEach(l=>{const[k,d,c]=l.split(",");v[k][bin(+d)]+=+c;});
 for(const k of ["in","out"]){const n=v[k].reduce((a,b)=>a+b,0);console.log(k,v[k].join(),n);}
 const s=slide("Implementation: Dataset","enwiki-2013 comes from the Laboratory for Web Algorithmics, University of Milan. Most articles have few links but a handful have hundreds of thousands, which is why load balancing matters.");
 txt(s,[{text:"enwiki-2013",options:{bold:true,color:S.a1}},{text:" is the link graph of English Wikipedia, from the Laboratory for Web Algorithmics, University of Milan. Each vertex is an article; each directed edge is a link from one article to another."}],.6,1.3,5.6,1.3);
 table(s,[["Property","Value"],["Vertices","4,206,785"],["Directed edges","101,355,853"],["Average degree","24.09"],["Maximum out-degree","8,104"],["Maximum in-degree","431,795"],["Largest weakly connected component","99.92% of vertices"],["File size (unweighted / weighted)","774 MiB / 1.13 GiB"]],.6,2.75,5.6,[3.5,2.1],.48,15);
 s.addChart(pres.charts.BAR,[{name:"In-degree",labels:lab,values:v.in.map(x=>x/1e6)},{name:"Out-degree",labels:lab,values:v.out.map(x=>x/1e6)}],{...ct,x:6.6,y:1.25,w:6.13,h:4.6,barGapWidthPct:50,chartColors:[H.accent3,H.accent1],showLegend:true,title:"Vertices by number of links",valAxisTitle:"Vertices (millions)",catAxisTitle:"Links per vertex",valAxisLabelFormatCode:"0.0",valAxisMinVal:0});
 txt(s,"Most articles have under 100 links, but a few have tens of thousands. Splitting by vertex count alone would leave threads with very uneven work.",6.8,5.9,5.9,.85,{fontSize:15});}
// 7
{const s=slide("Implementation: System Architecture","Top to bottom: load and partition, then the two processes run the same engine on their own partition, exchange vertex updates over MPI, and combine results. Two processes are drawn; the design supports any number.");
 box(s,"Load and partition: binary edge list → contiguous, edge-balanced vertex chunks",.6,1.3,12.13,.55,S.dk2,{fontSize:16});
 [.6,7.73].forEach((x,p)=>{ln(s,x+2.5,1.85,x+2.5,2.2);s.addShape(pres.shapes.ROUNDED_RECTANGLE,{x,y:2.2,w:5,h:3.5,rectRadius:.04,fill:{color:S.lt2},line:{color:S.a1,width:1.5}});
  txt(s,`MPI process ${p}: partition ${p}`,x+.25,2.3,4.5,.35,{bold:true,color:S.dk2});
  box(s,"CSR: out-edges\n(push)",x+.25,2.75,2.15,.65,S.a1,{fontSize:14});box(s,"CSC: in-edges\n(pull)",x+2.6,2.75,2.15,.65,S.a5,{fontSize:14});
  box(s,"Engine: picks push or pull each iteration",x+.25,3.52,4.5,.48,S.dk2,{fontSize:14});
  for(let t=0;t<4;t++)box(s,t<3?`Thread ${t}`:"Thread T",x+.25+t*1.15,4.12,1.05,.45,S.a6,{fontSize:14,margin:0});
  txt(s,"OpenMP threads with work stealing",x+.25,4.62,4.5,.28,{fontSize:14,align:"center"});
  box(s,"Shared memory: frontier bitmaps, vertex arrays",x+.25,5.02,4.5,.48,S.a4,{fontSize:14});ln(s,x+2.5,5.7,x+2.5,6.05);});
 box(s,"MPI\nvertex updates",5.95,3.45,1.43,1,S.a3,{fontSize:14,margin:2});ln(s,5.6,3.95,5.95,3.95,true,true);ln(s,7.38,3.95,7.73,3.95,true,true);
 box(s,"Global reduction: count active vertices → next iteration, or gather the result at process 0",.6,6.05,12.13,.5,S.dk2,{fontSize:16});
 txt(s,"Processing model: Gemini (Zhu et al., OSDI 2016)",.6,6.64,12.13,.25,{fontSize:11,color:S.a6});}
// 8
{const s=slide("Implementation: The Five Parallel Algorithms","All five use the same engine. They differ in what each vertex stores, what is sent along edges and which atomic operation merges updates.");
 table(s,[["Algorithm","What it finds","Value per vertex","Parallel update along an edge","Atomic used","Stops when"],["BFS","Vertices reachable from a root, level by level","Parent","Claim an unvisited neighbour","Compare-and-swap","Frontier is empty"],["CC","Weakly connected components","Label","Keep the smaller label","Write-min","No label changes"],["SSSP","Shortest distance from a root","Distance","Keep the shorter distance (weight 1)","Write-min","No distance changes"],["PageRank","Importance of each article","Rank","Add neighbour's rank ÷ out-degree","Write-add","10 iterations"],["BC","How often a vertex lies on shortest paths from a root","Path count, dependency","Forward: add path counts. Backward: add dependencies","Write-add","All levels traced back"]],.6,1.4,12.13,[1.35,2.75,1.75,2.93,1.6,1.75],[.5,.75,.6,.75,.75,.9],15);
 panel(s,.6,5.95,12.13,.75);txt(s,[{text:"PageRank:  ",options:{bold:true,color:S.a1}},{text:"rank(v) = 0.15 + 0.85 × Σ rank(u) ÷ outdegree(u), summed over all articles u that link to v"}],.9,5.95,11.5,.75,{valign:"middle"});}
// 9
{const s=slide("Implementation: Parallel BFS in Code","Compare-and-swap succeeds for exactly one thread, so a vertex gets exactly one parent. Fetch-and-add hands out chunks of 64 without a lock. Code is simplified for the slide.");
 const code=(h,t,x,y,w,hh)=>{txt(s,h,x,y,w,.35,{fontSize:17,bold:true,color:S.dk2});s.addText(t,{shape:pres.shapes.RECTANGLE,x,y:y+.42,w,h:hh,fontFace:"Courier New",fontSize:14,color:S.lt1,fill:{color:S.dk2},align:"left",valign:"middle",margin:10,isTextBox:true});};
 code("Push: claim out-neighbours","for (dst : out_neighbours(src))\n  if (parent[dst] == NONE &&\n      cas(&parent[dst], NONE, src))\n    active_out->set_bit(dst);",.6,1.3,6,1.4);
 code("Pull: look for an active in-neighbour","if (visited(dst)) return;\nfor (src : in_neighbours(dst))\n  if (active_in->get_bit(src)) {\n    emit(dst, src); break; }",.6,3.25,6,1.4);
 code("Load balancing: take 64 at a time","b = fetch_and_add(&state[t].curr, 64);\nif (b >= state[t].end) steal_from_others();",.6,5.2,6,1.0);
 [["No race on a vertex","cas lets only one thread set the parent, so each vertex is added once."],["Early exit saves work","In pull mode the scan stops at the first active in-neighbour, skipping the remaining edges."],["No idle threads","Each thread takes work from its own range, then from slower threads' ranges."]].forEach(([a,b],i)=>txt(s,[{text:a,options:{bold:true,fontSize:18,color:S.a1,breakLine:true}},{text:b}],7.1,1.72+i*1.95,5.63,1.4));}
// 10
{const s=slide("Implementation: Experimental Setup","Thread scaling uses one process. Process scaling keeps the total at 16 threads.");
 txt(s,"Platform",.6,1.4,5.8,.4,{fontSize:20,bold:true,color:S.dk2});table(s,[["Component","Value"],["Processor","Intel Core i5-1340P, 12 cores / 16 threads"],["Memory","16 GB (about 7.6 GiB available to Linux)"],["Operating system","Ubuntu 24.04 (WSL2)"],["Compiler","GCC 13.3 with OpenMP"],["MPI library","OpenMPI 4.1.6"]],.6,1.95,5.8,[1.8,4],.55,15);
 txt(s,"Experiments",6.9,1.4,5.8,.4,{fontSize:20,bold:true,color:S.dk2});table(s,[["Experiment","Configuration"],["Thread scaling","1 process; 1, 2, 4, 8, 16 threads"],["Process scaling","1×16, 2×8, 4×4 (processes × threads)"],["Serial comparison","Separate single-threaded program"],["Root vertices","Vertex 0, plus 4 random roots for validation"],["PageRank","10 iterations, damping 0.85"]],6.9,1.95,5.83,[1.9,3.93],.55,15);
 panel(s,.6,5.65,12.13,1.05);txt(s,"Example run: BFS with 1 process and 8 threads",.9,5.75,11.5,.35,{bold:true,color:S.dk2});txt(s,"OMP_NUM_THREADS=8 mpirun -np 1 ./toolkits/bfs enwiki-2013.bin 4206785 0",.9,6.17,11.5,.35,{fontFace:"Courier New"});}
// 11
section("Results and analysis");
{const s=slide("Results: Parallel Output Matches Serial","PageRank differs only beyond the fourth decimal place because floating-point additions happen in a different order.");
 table(s,[["Algorithm","Value checked","Parallel","Serial","Match"],["BFS","Vertices reached","3,748,464","3,748,464","Yes"],["CC","Weakly connected components","3,477","3,477","Yes"],["SSSP","Greatest distance from root","52 hops","52 hops","Yes"],["PageRank","Sum of all ranks","4,195,321.8712","4,195,321.8712","Yes"],["BC","Sum of dependencies","23,019,244","23,019,244","Yes"]],.6,1.4,12.13,[1.9,4,2.6,2.6,1.03],.53,16);
 [["89.1%","of articles can be reached from each root tested"],["3,477","weakly connected components; the largest holds 99.92% of articles"],["6.14 hops","average distance from the root to a reachable article"]].forEach(([a,b],i)=>{const x=.6+i*4.14;panel(s,x,5,3.85,1.7);txt(s,a,x+.25,5.15,3.4,.6,{fontSize:30,bold:true,color:S.a1});txt(s,b,x+.25,5.85,3.4,.75,{fontSize:15});});}
// 12
const th=["1","2","4","8","16"],T=[[1.2842,.6278,.4091,.2358,.7372],[7.2762,3.7906,2.12,1.1632,.938],[3.2042,1.827,.9608,.5717,.8455],[9.2326,5.3747,2.9327,1.7924,1.3775],[3.5511,1.9066,1.1556,.6361,1.1788]],SP=[[1,2.05,3.14,5.45,1.74],[1,1.92,3.43,6.26,7.76],[1,1.75,3.34,5.6,3.79],[1,1.72,3.15,5.15,6.7],[1,1.86,3.07,5.58,3.01]];
{const s=slide("Results: Run Time Falls up to 8 Threads","The vertical scale is logarithmic. BFS, SSSP and BC turn upward at 16 threads; CC and PageRank continue down.");
 s.addChart(pres.charts.LINE,AL.map((a,i)=>({name:a,labels:th,values:T[i]})),{...ct,x:.6,y:1.25,w:6.5,h:5.5,chartColors:AC,lineSize:2.5,lineDataSymbolSize:8,showLegend:true,title:"Mean run time (log scale)",valAxisTitle:"Seconds",catAxisTitle:"OpenMP threads",valAxisLogScaleBase:10,valAxisMinVal:.1,valAxisMaxVal:10,valAxisCrossesAt:.1});
 txt(s,"Mean time in seconds",7.4,1.4,5,.4,{fontSize:18,bold:true,color:S.dk2});table(s,[["Threads",...th],...AL.map((a,i)=>[a,...T[i].map(x=>x.toFixed(2))])],7.4,1.9,5.33,[1.33,.8,.8,.8,.8,.8],.42,15);
 txt(s,bullets(["All five algorithms get faster at each step from 1 to 8 threads.","PageRank is the heaviest: 9.23 s on 1 thread, 1.38 s on 16.","BFS is the lightest, and fastest at 8 threads: 0.24 s.","At 16 threads BFS, SSSP and BC slow down."]),7.4,4.65,5.33,2.1);}
// 13
{const s=slide("Results: 5.2–6.3× Speedup on 8 Threads","Efficiency is speedup divided by thread count. It falls as threads are added.");
 s.addChart(pres.charts.LINE,[...AL.map((a,i)=>({name:a,labels:th,values:SP[i]})),{name:"Ideal",labels:th,values:[1,2,4,8,16]}],{...ct,x:.6,y:1.25,w:7.2,h:5.5,chartColors:[...AC,"A9B4BB"],lineSize:2.5,lineDataSymbolSize:7,showLegend:true,title:"Speedup over 1 thread",valAxisTitle:"Speedup (×)",catAxisTitle:"OpenMP threads",valAxisMinVal:0,valAxisMaxVal:16,valAxisMajorUnit:2});
 txt(s,"Parallel efficiency",8.2,1.4,4.5,.4,{fontSize:18,bold:true,color:S.dk2});
 const E=[[102,78,68,11],[96,86,78,48],[88,83,70,24],[86,79,64,42],[93,77,70,19]];table(s,[["Threads","2","4","8","16"],...AL.map((a,i)=>[a,...E[i].map(x=>x+"%")])],8.2,1.9,4.53,[1.33,.8,.8,.8,.8],.42,15);
 txt(s,bullets(["Scaling is close to ideal at 2 threads.","At 8 threads each core still does 64–78% useful work.".replace("each core still does 64–78% useful work","efficiency is still 64–78%"),"Beyond that, shared memory bandwidth and synchronisation are the likely limits."]),8.2,4.65,4.53,2.1);}
// 14
{const f=[1,1,6,457,33277,673868,2006551,842860,165234,20621,3230,799,336,239,144,113];
 const s=slide("Analysis: Three BFS Levels Do Most of the Work","Levels 5, 6 and 7 hold 3,523,279 of 3,748,464 reached vertices. The other levels are short, but threads must still start and synchronise for each one.");
 s.addChart(pres.charts.BAR,[{name:"Active vertices",labels:f.map((_,i)=>String(i)),values:f.map(x=>x/1e6)}],{...ct,x:.6,y:1.25,w:7.8,h:5.5,barGapWidthPct:35,chartColors:[H.accent1],showLegend:false,title:"BFS active vertices per level (levels 0–15 of 53)",valAxisTitle:"Active vertices (millions)",catAxisTitle:"BFS level",valAxisMinVal:0,valAxisLabelFormatCode:"0.0"});
 side(s,"What this shows",["Levels 5–7 hold 94% of the vertices reached, so parallel work is concentrated there.","46 of the 53 levels have fewer than 1,000 active vertices: too little work for 16 threads.","Every level still ends with threads synchronising, so overhead builds up.","Large levels suit pull; the long tail of small levels suits push."],8.8,1.4,3.93,5.3);}
// 15
{const s=slide("Analysis: 16 Threads Help Only Some Algorithms","The explanation on the right is the likely cause; it was not measured with hardware counters.");
 s.addChart(pres.charts.BAR,[{name:"8 threads",labels:AL,values:T.map(x=>x[3])},{name:"16 threads",labels:AL,values:T.map(x=>x[4])}],{...ct,x:.6,y:1.25,w:7.8,h:5.5,barGapWidthPct:60,chartColors:[H.accent1,H.accent3],showLegend:true,showValue:true,dataLabelPosition:"outEnd",dataLabelFormatCode:"0.00",title:"Mean run time at 8 and 16 threads",valAxisTitle:"Seconds (lower is better)",catAxisTitle:"Algorithm",valAxisMinVal:0,valAxisLabelFormatCode:"0.0"});
 side(s,"Two groups",["Faster with 16: CC and PageRank work over large parts of the graph in each iteration.","Slower with 16: BFS, SSSP and BC pass through many small frontiers.","BFS also becomes unpredictable: its variation rises from 9% to 91% of the mean.","Likely cause: synchronisation, plus competition when all 16 hardware threads are busy."],8.8,1.4,3.93,5.3);}
// 16
{const s=slide("Analysis: Threads or Processes?","Total thread count is fixed at 16. MPI processes cannot share the graph arrays directly, so they exchange messages even on one machine. Each point is the mean of five runs.");
 const M=[[1,1,1,1,1],[1.19,.88,1.07,.89,1.15],[.78,.68,.95,.66,.91]];
 s.addChart(pres.charts.BAR,["1 process × 16 threads","2 processes × 8 threads","4 processes × 4 threads"].map((n,i)=>({name:n,labels:AL,values:M[i]})),{...ct,x:.6,y:1.25,w:7.8,h:5.5,barGapWidthPct:50,chartColors:[H.accent6,H.accent1,H.accent2],showLegend:true,showValue:true,dataLabelPosition:"outEnd",dataLabelFormatCode:"0.00",title:"Speed relative to 1 process × 16 threads",valAxisTitle:"Relative speed (higher is better)",catAxisTitle:"Algorithm",valAxisMinVal:0,valAxisMaxVal:1.4,valAxisMajorUnit:.2,valAxisLabelFormatCode:"0.0"});
 side(s,"What this shows",["Two processes help BFS, SSSP and BC by 7–19%, but slow CC and PageRank.","Four processes are slower for every algorithm.","Processes must exchange messages; threads simply share memory.","Extra memory: SSSP needs 1.8 GiB with one process and 2.5 GiB with four."],8.8,1.4,3.93,5.3);}
// 17
{const s=slide("Analysis: Parallel Compared with Serial","The serial program is our own single-threaded baseline. For SSSP it uses BFS, which is equivalent because all weights are 1.");
 s.addChart(pres.charts.BAR,[{name:"Speedup",labels:["CC","PageRank","SSSP","BC","BFS"],values:[1.64,4.99,5.19,9.02,12.58]}],{...ct,x:.6,y:1.25,w:6.4,h:5.5,barDir:"bar",barGapWidthPct:45,chartColors:[H.accent1],showLegend:false,showValue:true,dataLabelPosition:"outEnd",dataLabelFormatCode:'0.0"×"',title:"Best parallel time compared with serial",valAxisTitle:"Times faster than serial",catAxisTitle:"Algorithm",showCatAxisTitle:false,valAxisMinVal:0,valAxisMaxVal:14,valAxisMajorUnit:2});
 table(s,[["Algorithm","Serial (s)","Parallel (s)","Threads"],["BFS","2.97","0.24","8"],["BC","5.74","0.64","8"],["SSSP","2.97","0.57","8"],["PageRank","6.88","1.38","16"],["CC","1.54","0.94","16"]],7.4,1.4,5.33,[1.53,1.25,1.4,1.15],.42,15);
 txt(s,bullets(["BFS gains the most, 12.6×. Pull mode also skips edges, so it does less work than plain serial BFS.","CC gains the least, 1.6×. The serial version uses union-find, which needs far less work than passing labels.","Choosing a good algorithm matters as much as adding threads."]),7.4,4.2,5.33,2.5);}
// 18
{const s=slide("Analysis: Key Findings");
 [["5 of 5","algorithms correct","Every parallel result matches the serial program."],["5.2–6.3×","speedup on 8 threads","Efficiency stays between 64% and 78%."],["8 threads","best for BFS, SSSP and BC","CC and PageRank run fastest with 16."],["1 process","a good choice on one machine","Four processes are slower for all five algorithms."],["94%","of BFS vertices in 3 levels","The many small levels likely limit thread scaling."],["12–39 s","average graph loading time","Every algorithm runs in under 2 s on 8 threads, so loading dominates."]].forEach(([a,b,c],i)=>{const x=.6+(i%3)*4.14,y=1.4+Math.floor(i/3)*2.75;panel(s,x,y,3.85,2.5);txt(s,a,x+.25,y+.2,3.4,.7,{fontSize:34,bold:true,color:S.a1});txt(s,b,x+.25,y+.95,3.4,.4,{fontSize:17,bold:true,color:S.dk2});txt(s,c,x+.25,y+1.42,3.4,.95);});}
(async()=>{await pres.writeFile({fileName:OUT});await applyTheme(OUT,THEME);})();
