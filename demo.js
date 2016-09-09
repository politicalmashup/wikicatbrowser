$(document).ready(function(){
	// *** get arguments from url ****
	var urlParam = function(name, w){
    w = w || window;
    var rx = new RegExp('[\&|\?]'+name+'=([^\&\#]+)'),
        val = w.location.search.match(rx);
    return !val ? '':val[1];
	}
	
	/*
	set important parameters and defaults
	*/
/*
	var	defaultStartYear=1994,
		defaultEndYear=2013;
	var startYear =  urlParam('start') != '' ?  urlParam('start') : defaultStartYear;
	var endYear = urlParam('end') != '' ?  urlParam('end') : defaultEndYear;
*/
	var POV = urlParam('POV') != '' ?  urlParam('POV') : "Europese_Unie";
	var searchText = "";
	console.log("Parameters: POV: " + POV);
	
	
	// ***** process user input from search text entry box ****
	$(document).on('click', 'form[role="search"] button[type="submit"]', function(event) {
		event.preventDefault();
		var form = $(this).closest('form'),
			input = form.find('input');
		searchText = input.val();
		form.addClass('active');
		console.log("searched text: " + input.val());
		//TODO query importance for all visible links
		// update the links
		d3.select("#treeContainer").select("#svg").selectAll("path.link")
			//TODO set stroke-width according to importance value returned from query
			.attr("style", function(d) {return pathStrokeWidth(d);});
		});

	
	//*** sidebar ***
	$('#slide-submenu').on('click',function() {			        
        $(this).closest('.panel').fadeOut('slide',function(){
        	$('.mini-submenu').fadeIn();	
        });
        
      });

	$('.mini-submenu').on('click',function(){
		openSidePanel();
	})
	// opens the sidePanel 
	function openSidePanel() {
		$('#sidePanel').toggle('slide', {direction: 'right'});
        $('.mini-submenu').hide();
	} 

	
/**** draw the tree **/	
var m = [10, 30, 10, 30],//margins for tree inside svg
	// make svg full width
	w = $("#rowNoGutter").innerWidth()-40, // default padding of col class is 15 px left and right
    //h = 800 - m[0] - m[2],
	h = $(window).height() - 140,
    i = 0,
    root;
	
var resultsAccordionHeight = h - $('#panelHeading').outerHeight();
$('#ResultsAccordion').attr("style", "overflow-y: auto; max-height: " + resultsAccordionHeight +"px");
	
console.log(m[3]);
var tree = d3.layout.tree()
	.nodeSize([45, 45]) //TODO change node size here to fit maximum value of size (2 times value)
    //.size([h, w])
	;

var diagonal = d3.svg.diagonal()
    .projection(function(d) {
		//console.log("called diagonal for" + d.id);
		return [d.y, d.x]; });


var vis = d3.select("#treeContainer").append("svg:svg")
	.attr("id", "svg")
	.attr("class","svg_container")
    .attr("width", w)
    .attr("height", h)
    .style("overflow", "scroll")
    //.style("background-color","#EEEEEE")
	.attr("style", "outline: thin solid #337ab7;")
	.call(zm = d3.behavior.zoom().scaleExtent([0.1,5]).on("zoom", redraw)).append("g")
    .attr("transform", "translate(" + m[3] +"," + h/2 + ")")
	;

	//necessary so that zoom knows where to zoom and unzoom from
	zm.translate([m[3],  h/2]);

//TODO put search here
d3.json("http://u027720.hum.uva.nl:8080/flask/getcatinfo?catid="+POV, function(json) {
//d3.json("http://u027720.hum.uva.nl:8080/flask/getsubnodes?catid="+POV, function(json) {
//d3.json("miniFlare.json", function(json) {
  //treeData = json;
//	console.log("treeData");
//	console.log(treeData);

  //root = treeData[0];
//	console.log(treeData[0]);
	root = json;
  root.x0 = h / 2;
  root.y0 = 0;

  function toggleAll(d) {
    if (d.children) {
      d.children.forEach(toggleAll);
      toggle(d);
    }
  }

  // Initialize the display to show a few nodes.
  //console.log(root.children);
  // TODO reintroduce
  //root.children.forEach(toggleAll);
  //toggle(root.children[1]);
  //toggle(root.children[1].children[2]);
  //toggle(root.children[9]);
  //toggle(root.children[9].children[0]);

  update(root);

});

function update(source) {
  var duration = d3.event && d3.event.altKey ? 5000 : 500;

  // Compute the new tree layout.
  var nodes = tree.nodes(root).reverse();

  // Normalize for fixed-depth.
  nodes.forEach(function(d) { d.y = d.depth * 200; });

  // Update the nodes…
  var node = vis.selectAll("g.node")
      .data(nodes, function(d) { return d.id || (d.id = ++i); });

  // Enter any new nodes at the parent's previous position.
  var nodeEnter = node.enter().append("svg:g")
      .attr("class", "node")
      .attr("transform", function(d) { return "translate(" + source.y0 + "," + source.x0 + ")"; })
	  ;

	// path specifications for the node shapes
	/*function circle(d) {// radius = d.value, center = 0
		return "M 0, 0 m -" + d.value + ", 0 a " + d.value + "," + d.value + " 0 1,0 " + d.value*2 + ",0 a " + d.value + "," + d.value +" 0 1,0 -" + d.value*2 + ", 0";
	}
	
	function square(d) {// side length = d.value, center = 0
		return "M -" +d.value +" 0 v " + d.value + " h " + 2*d.value + " v -" + 2*d.value + " h -"+ 2*d.value + " Z";
	}*/

	// shape of the nodes
  nodeEnter.append("path")
	  // moved "on click to svg:circle" from nodeEnter, because should only toggle if clicked on circle, when clicked on text "clack" is performed
	  // don't know what is the difference between these two variants: 
	  //.attr("class", "hyper").on("click", function(d) { toggle(d); update(d); });
	  //.on("click", function(d) { toggle(d); update(d); });	  	  
	//.attr("class", "hyper").on("click", function(d) { (d.type == "non-terminal") ? toggle(d); update(d);})
	//TODO need toggle d AND update d?
	.attr("class", "hyper").on("click", function (d) { 
			if (d.type == "non-terminal") {
				toggle(d); update(d);
			}})
	.attr("d", 
	// leaf nodes are squares, inner nodes are circles, need to check for d.children and d._children
		function(d) { return (d.type == "non-terminal") ?  circle(d) : square(d); })
	.style("fill", function(d) { return color(d); })
	//TODO later on remove stroke, but have noes with white color now
	.style("stroke", "lightsteelblue")
	// only have pointer cursor for inner nodes, leaf nodes cannot be expanded further
	.style("cursor", function (d) {return (d.type == "non-terminal") ? "pointer" : "default";})
    //.call(force.drag)
	;
	
	
	
	function toggleAndUpdate(d) {
		toggle(d);
		update(d);
	}
	
	function doNothing() {}

  nodeEnter.append("svg:text")
		// if text of inner nodes is to displayed left, return negative value for inner nodes
		//TODO replace d.importance with side length of box!
      .attr("x", function(d) { console.log(d); return getWidth(d) +2; })
      .attr("dy", ".35em")
	  //TODO maybe anchor all at the start
      //.attr("text-anchor", function(d) { return d.children || d._children ? "end" : "start"; })
	   .attr("text-anchor", "start")
      .text(function(d) { return d.name; })
      .style("fill-opacity", 1e-6)
	  // the following three lines of codes set the font size based on the length of the node text
	 .style("font-size", "1px")
	.each(getSize)
	.style("font-size", function(d) { return d.scale + "px"; })
	  .attr("class", "hyper").on("click", clack);

// compute font size for node
function getSize(d) {
  var bbox = this.getBBox(),
      cbbox = this.parentNode.getBBox(),
      //assume 220 as max distance between 2 nodes
	  scale = 220/bbox.width;
	  // set maximum font size to 18 px and min font size to 8 px
  d.scale = Math.max(Math.min(18, scale), 8);
  
}	  

  // Transition nodes to their new position.
  var nodeUpdate = node.transition()
      .duration(duration)
      .attr("transform", function(d) { return "translate(" + d.y + "," + d.x + ")"; });

	// not sure whether these selections of circles still work
  nodeUpdate.select("circle")
      .attr("r", 4.5)
      .style("fill", function(d) { return d._children ? "lightsteelblue" : "#fff"; }); //#fff is white

  nodeUpdate.select("text")
      .style("fill-opacity", 1);

  // Transition exiting nodes to the parent's new position.
  var nodeExit = node.exit().transition()
      .duration(duration)
      .attr("transform", function(d) { return "translate(" + source.y + "," + source.x + ")"; })
      .remove();

  nodeExit.select("circle")
      .attr("r", 1e-6);

  nodeExit.select("text")
      .style("fill-opacity", 1e-6);

  // Update the links…
  var link = vis.selectAll("path.link")
	.attr("style", "stroke-width: 10 px")
      .data(tree.links(nodes), function(d) { 
	  //console.log(d.target.id);
	  return d.target.id; });

  // Enter any new links at the parent's previous position.
  link.enter().insert("svg:path", "g")
      .attr("class", "link")
      .attr("d", function(d) {
        var o = {x: source.x0, y: source.y0};
        return diagonal({source: o, target: o});
      })
    .transition()
      .duration(duration)
      .attr("d", diagonal);

	// set style according to importance of the target node for search term
	// do not do this in link.enter() because style has to affect all links, not only newly entered ones
	link.attr("style", function(d) {return pathStrokeWidth(d);});
  // Transition links to their new position.
  link.transition()
      .duration(duration)
      .attr("d", diagonal);

  // Transition exiting nodes to the parent's new position.
  link.exit().transition()
      .duration(duration)
      .attr("d", function(d) {
        var o = {x: source.x, y: source.y};
        return diagonal({source: o, target: o});
      })
	  .attr("style", function(d) {return pathStrokeWidth(d);})
      .remove();

  // Stash the old positions for transition.
  nodes.forEach(function(d) {
    d.x0 = d.x;
    d.y0 = d.y;
  });
 
 
 	// path specifications for the node shapes
	function circle(d) {// radius = d.importance, center = 0
		radius = getWidth(d)/2;
		return "M 0, 0 m -" + radius + ", 0 a " + radius + "," + radius + " 0 1,0 " + radius*2 + ",0 a " + radius + "," + radius +" 0 1,0 -" + radius*2 + ", 0";
	}
	
	function square(d) {// side length = d.importance, center = 0
		sideLength = getWidth(d)/2;
		return "M -" +sideLength +" 0 v " + sideLength + " h " + 2*sideLength + " v -" + 2*sideLength + " h -"+ 2*sideLength + " Z";
	}
	
	// converts recency score to hex color
	function color(d) {
		//TODO should depend on d.recency
		return "#ff0000";
	}
	
	function getWidth(d) {
		//TODO do sth. with d.importance
		return 20;
		
	}
 
 
}

function getChildren( request) {
				return $.ajax( {
					url: "http://u027720.hum.uva.nl:8080/flask/getsubnodes",
					data: "catid="+request,
					dataType: "json",
				} );
};

function getNEs( request) {
				return $.ajax( {
					url: "http://u027720.hum.uva.nl:8080/flask/getsubents",
					data: "catid="+request,
					dataType: "json",
				} );
};

function getSpeeches( request) {
				return $.ajax( {
					url: "http://u027720.hum.uva.nl:8080/flask/getsubspeech",
					data: "entid="+request,
					dataType: "json",
				} );
};

function getSearchScores( searchText, catId) {

				console.log("query search score for searchText" + searchText + " catId " + catId);
				return $.ajax( {
					url: "http://u027720.hum.uva.nl:8080/flask/dosearchallcat",
					data: {query: searchText, catid: catId},
					dataType: "json",
				} );
};


//Redraw for zoom
function redraw() {
  //console.log("here", d3.event.translate, d3.event.scale);
  vis.attr("transform",
      "translate(" + d3.event.translate + ")"
      + " scale(" + d3.event.scale + ")");
}

// Toggle children.
function toggle(d) {
	console.log("toggle d");
	console.log(d);
	// only retrieve children if we haven't already
	if (!d.children || d._children) {
	$.when(getChildren(d.name.replace(/ /g, "_"))).done(function(newChildren){
		console.log("new children");
		console.log(newChildren); //TODO was addtheseJson.children
		// retrieve children
		//$.getJSON(addthese.json, function(addTheseJSON) {
		var newnodes = tree.nodes(newChildren).reverse();
		d.children = newnodes[0];
		update(d);
	});
	}
	//console.log(d.name);
  if (d.children) {
    d._children = d.children;
    d.children = null;
  } else {
    d.children = d._children;
    d._children = null;
  }
}	
	
		function clack(d) {
		// remove the old terms (all childs of the accordion)
		var accordion = $("#ResultsAccordion")[0];
		$('div[name=NE]').remove();

		// fill with the new terms
		var id = 0;
		//TODO load NEs here
			
			$.when(getNEs(d.id)).done(function(NEs){
				console.log("requested NEs");
				console.log(NEs);
				NEs.forEach(function (n) {
			//d.NEs.forEach(function(n) {
					//console.log("Add a NE entry" + n.name);
					var accordion = $("#ResultsAccordion");
					
					var NE = $('<div />')
						.attr("name", "NE") // each name should only occur once
						.attr("class", "panel panel-default");

						
					//content of NE heading - text of NE, onClick opens the list
					var a = $('<a />')
					.attr('href', "#"+id)// reference to the item that contains the list
					.text(n.name)
					.attr("data-toggle", "collapse")
					.attr("data-parent", "#accordion");
					
					var NE_title = $('<div />')
						.attr("class", "panel-title")
						.append(a);
						
					var NE_heading = $('<div />')
						.attr("class", "panel-heading")
						.append(a);
				
					NE.append(NE_heading);
					
					
					// this is the collapsible list
					var collapsible = $('<div />')
						.attr("id", id)
						.attr("class", "panel-collapse collapse");
					
					var listGroup = $('<div />')
						.attr("class", "list-group");
					
					// list inside the collapsible
					//var list = $('<ul />')
						//.attr("style", "list-style-type:none");
					//	.attr("style", "collapse panel-collapse");

					// for each href add a list entry
					$.when(getSpeeches(n.id)).done(function(speeches){
						console.log("speeches");
						console.log(speeches);
						//n.links.forEach(function (l) {
						speeches.forEach(function (l) {
							//console.log("Add a list entry" + l.name);
							var listEntry = $('<div />')
								.attr("class", "list-group-item");
							var listEntryLink = $('<a />')
							//TODO give some unique ids- don't need IDs?
							//.attr("id", l.name)
							.text(l.title + " (" + l.frequency + ")")
							.attr('href', buildLink(l.id, n.name))
							.attr("target", "_blank"); // opens speech in new tab
							listEntry.append(listEntryLink);
							listGroup.append(listEntry);
							//list.append(listEntry)
						});
						
					});
				

						
				// append this NE to the accordion		
				accordion.append(NE.append(collapsible.append(listGroup)));
				// increment collapsible ID
				id++;
			
				});
			});
		
		// if the side panel was collapsed, open it
		if ( $("#sidePanel" ).is( ":hidden" )) {
			openSidePanel();
		};
		
		/*
		creates the link to a speech
		*/
		function buildLink(speechId, entity) {
			// target pattern: http://resolver.politicalmashup.nl/debateid?view=html&q="entityname"#speechid
			var delimiter = '.',
				end = 5,
				split = speechId.split(delimiter),
				debateId = split.slice(0, end).join(delimiter);
			//console.log(debateId, speechId);
			return "http://resolver.politicalmashup.nl/"+debateId+"?view=html&q=\""+entity+"\"#"+speechId;
		}
		
	}
	
	/*
	for a link with specified target.id returns the path stroke-width
	if there is a search text, queries for the importance of this text, else returns the default
	*/
	function pathStrokeWidth(d) {
		//console.log(searchText);
		//console.log(d.target.id);
		var strokeWidth = 1;
		if (searchText != "") {
			console.log("performed search");
			$.when(getSearchScores(searchText, d.target.id)).done(function(score){
				//console.log(score.score);
				if (score.score > 0) {
					strokeWidth = score.score;
				}
			});
		}
		return "stroke-width: "+strokeWidth+"px";
	}
});
