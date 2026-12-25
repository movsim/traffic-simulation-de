/**
##########################################################
stationary detector  object constructor:
##########################################################
creates a stationary (cross-section) detector 
at a road segment at logical longitudinal coordinate u, 
updating its counts every dtAggr seconds. 

The macroscopic output also aggregates over all lanes while the 
microscopic output also gives the lane index of the passage event

@param road:          the road segement at which the detector is positioned
@param u:             the logical longitudinal coordinate [m] of the detector
@param dtAggr:        aggregation time [s] of the macroscopic output
                      (typically, top-level var dt_SDD passed)
*/

function stationaryDetector(road,u,dtAggr){
    //console.log("in stationaryDetector cstr: road=",road);
  this.road=road;
  this.u=u;
  this.dtAggr=dtAggr;
  this.exportString=""; // for export to file

    if(this.u>road.roadLen){
	console.log("Warning: trying to place a detector at position u=",
		    this.u," greater than the road segment length ",
		    road.roadLen," resetting u=",road.roadLen);
	this.u=road.roadLen;
    }

    // initializing macroscopic records

    this.iAggr=0;
    this.historyFlow=[];
    this.historySpeed=[];
    this.historyFlow[0]=0;
    this.historySpeed[0]=0;
    this.vehCount=0; // counting inside each aggregation interval (all lanes)
    this.speedSum=0; // summing inside each aggregation interval
    this.nLanes=this.road.nLanes;
    // positions of the regular vehicles at the last update, by vehicle id
    this.uOld=this.getPositions();
}


stationaryDetector.prototype.getPositions=function(){
  return new Map(this.road.veh.filter(function(veh){return veh.isRegularVeh();})
		 .map(function(veh){return [veh.id, veh.u];}));
}


stationaryDetector.prototype.update=function(time,dt){
    // count every vehicle that has passed this.u since the last update;
    // several vehicles (lanes) can pass within one time step
    var L=this.road.roadLen;
    for(var i=0; i<this.road.veh.length; i++){
	var veh=this.road.veh[i];
	var uOld=this.uOld.get(veh.id);
	if(uOld===undefined){continue;}
	var toDet=this.u-uOld;   // distance to detector at the last update
	var moved=veh.u-uOld;    // distance driven since then
	if(this.road.isRing){    // periodic BC
	    toDet=(toDet+L)%L;
	    moved=(moved+L)%L;
	}
	if((toDet>0)&&(toDet<=moved)&&(moved<0.5*L)){
            // if desired, add single-vehicle data record here
	    this.vehCount++;
	    this.speedSum += veh.speed;
	}
    }
    this.uOld=this.getPositions();


    if(time>=this.iAggr*this.dtAggr+this.dtAggr){
      this.iAggr++;
      this.historyFlow[this.iAggr]=this.vehCount/this.dtAggr;
      this.historySpeed[this.iAggr]=this.speedSum/this.vehCount;
      this.vehCount=0;
      this.speedSum=0;

      if(downloadActive){this.updateExportString();}
      
      if(false){
	console.log("\nnew aggregation:",
		    " this.historyFlow[",this.iAggr,"]=",
		    this.historyFlow[this.iAggr],
		    " this.historySpeed[",this.iAggr,"]=",
		    this.historySpeed[this.iAggr]);
      }
    }
}


stationaryDetector.prototype.updateExportString=function(){

  var rest=time/this.dtAggr-Math.floor((time+0.0001)/this.dtAggr);
  
  if(rest<dt-0.0001){
    var flowStr=Math.round(3600*this.historyFlow[this.iAggr])
    var speedStr=((this.historyFlow[this.iAggr]>0)
		  ? Math.round(3.6*this.historySpeed[this.iAggr])
		  : "--");
    this.exportString=this.exportString+"\n"+time.toFixed(0)
      +"\t\t"+flowStr+"\t\t"+speedStr;
    
  }
}
 
stationaryDetector.prototype.writeToFile= function(filename){
  console.log("\nin road.writeVehiclesSimpleToFile(): roadID=",this.road.roadID,
	      " filename=",filename);
  
  console.log("stationaryDetector.exportString=\n",this.exportString);
  download(this.exportString, filename); // download(.) in control_gui.js
}



stationaryDetector.prototype.reset=function(){
  this.iAggr=0;
  this.historyFlow=[];
  this.historySpeed=[];
  this.historyFlow[0]=0;
  this.historySpeed[0]=0;
  this.vehCount=0; // counting inside each aggregation interval (all lanes)
  this.speedSum=0; // summing inside each aggregation interval
  this.uOld=new Map(); // vehicles are re-initialized at a restart
}


stationaryDetector.prototype.display=function(textsize){
    //console.log("in stationaryDetector.display(textsize)");
 
  ctx.font=textsize+'px Arial';

  var flowStr="Flow: "+Math.round(3600*this.historyFlow[this.iAggr])
    +" veh/h";
  var speedStr="Speed: "+((this.historyFlow[this.iAggr]>0)
			  ? Math.round(3.6*this.historySpeed[this.iAggr])
			  : "--")+" km/h";
  var densStr="Dens.: "+((this.historyFlow[this.iAggr]>0)
			 ? Math.round(1000*this.historyFlow[this.iAggr]
				      /this.historySpeed[this.iAggr])
			 : "--")+" veh/km";
	
 

    var phi=this.road.get_phi(this.u,this.road.traj);
    var cphi=Math.cos(phi);
    var sphi=Math.sin(phi);
    
    var roadWidth=this.road.nLanes*this.road.laneWidth;
    //var toRight_axis=-0.5*roadWidth-(2.2+1.8*Math.abs(sphi))*laneWidth;
    var toRight_axis=-0.5*roadWidth-(2.4+2.0*Math.abs(sphi))*laneWidth;//book
    var xPixCenter=this.road.get_xPix(this.u, toRight_axis);
    var yPixCenter=this.road.get_yPix(this.u, toRight_axis);
    var boxWidth=8.2*textsize;
    var boxHeight=3.6*textsize;

    // the detector line

    var detLineWidth=0.2;    // [m]
    var detLineDist=2;     // dist of the loops of double-loop detector [m]
    var detLineLength=this.road.nLanes*this.road.laneWidth;

    var xCenterPix1=  scale*this.road.traj[0](this.u-0.5*detLineDist);
  var yCenterPix1= -scale*this.road.traj[1](this.u-0.5*detLineDist);//minus!!
    var xCenterPix2=  scale*this.road.traj[0](this.u+0.5*detLineDist);
    var yCenterPix2= -scale*this.road.traj[1](this.u+0.5*detLineDist); 
    var wPix=scale*detLineWidth;
    var lPix=scale*detLineLength;

    ctx.fillStyle="rgb(0,0,0)";
    ctx.setTransform(cphi,-sphi,sphi,cphi,xCenterPix1,yCenterPix1);
    ctx.fillRect(-0.5*wPix, -0.5*lPix, wPix, lPix); // first line double det
    ctx.setTransform(cphi,-sphi,sphi,cphi,xCenterPix2,yCenterPix2);
    ctx.fillRect(-0.5*wPix, -0.5*lPix, wPix, lPix); // second line double det


    // the textbox

    ctx.setTransform(1,0,0,1,0,0); 
    ctx.fillStyle="rgb(255,255,255)";
    ctx.fillRect(xPixCenter-0.5*boxWidth, yPixCenter-0.5*boxHeight,boxWidth,boxHeight);
    ctx.fillStyle="rgb(0,0,0)";
    ctx.fillText(flowStr,xPixCenter-0.46*boxWidth,yPixCenter-0.2*boxHeight);
    ctx.fillText(speedStr,xPixCenter-0.46*boxWidth,yPixCenter+0.1*boxHeight);
    ctx.fillText(densStr,xPixCenter-0.46*boxWidth,yPixCenter+0.4*boxHeight);
}




