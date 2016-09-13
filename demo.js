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
	// keeps the category id to which the currently loaded speeches belong
	var currentCategory = "",
		numDisplayedEntities = 0, //stores how many entities are currently stored for the "load more" functionality
		numDisplayedSpeeches = {}; // for every entity stores the number of loaded speeches and number of max. speeches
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
			.attr("style", function(d) { $.when(pathStrokeWidth(d)).done(function(strokewidth){
				console.log(strokewidth)});  return pathStrokeWidth(d);});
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

// node colors
var color = d3.scale.quantize();
//var color = d3.scale.log();//quantize();
//color.domain([-6.429719, 5.888795]);
//color.domain([-4.127134, 10.86489]);
color.domain([0,1]);
color.range(['#fed976','#feb24c','#fd8d3c', '#f03b20', '#bd0026', '#800026']);

// node sizes
var minNodeWidth = 8,
	maxNodeWidth = 45; //TODO change here maximum side length of square nodes /diameter of circles	
	
var tree = d3.layout.tree()
	.nodeSize([maxNodeWidth, maxNodeWidth])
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

//load info for the root node
d3.json("http://u027720.hum.uva.nl:8080/flask/getcatinfo?catid="+POV, function(json) {
	// add the category id to the json
	json["id"] = POV;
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
	console.log("update on "+ source.name);
	console.log(source);
  var duration = d3.event && d3.event.altKey ? 5000 : 500;

  // Compute the new tree layout.
  nodes = tree.nodes(root).reverse();
  var nodes = tree(root);
  
  var horizontalNodeDist = 260;

  // Normalize for fixed-depth.
  nodes.forEach(function(d) { d.y = d.depth * horizontalNodeDist; });

  // Update the nodes…
  var node = vis.selectAll("g.node")
      .data(nodes, function(d) { return d.id; });
	  
	//console.log("recency scores");
	//console.log(nodes.map(function(d){return d.recency;}));
	
  var 	recencyMin = Math.min.apply(Math, nodes.map(function(d){return (d.recency);})),
		recencyMax = Math.max.apply(Math, nodes.map(function(d){return (d.recency);})),
		importanceMin = Math.min.apply(Math, nodes.map(function(d){return (d.importance);})),
		importanceMax = Math.max.apply(Math, nodes.map(function(d){return (d.importance);}));
  //var recencyMin = Math.min(nodes, function(d) {return d.recency});
  console.log(recencyMin, recencyMax, importanceMin, importanceMax);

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
	  // moved "on click to svg:circle" from nodeEnter, because should only toggle if clicked on circle, when clicked on text "loadSpeeches" is performed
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
		function(d) { return (d.type == "non-terminal") ?  circle(d, importanceMin, importanceMax) : square(d, importanceMin, importanceMax); })
	.style("fill", function(d) { return getColor(d, recencyMin, recencyMax); })
	//TODO later on remove stroke, but have noes with white color now
	//.style("stroke", "lightsteelblue")
	// only have pointer cursor for inner nodes, leaf nodes cannot be expanded further
	.style("cursor", function (d) {return (d.type == "non-terminal") ? "pointer" : "default";})
    //.call(force.drag)
	;

  nodeEnter.append("svg:text")
		// if text of inner nodes is to displayed left, return negative value for inner nodes
      .attr("x", function(d) { return getWidth(d, importanceMin, importanceMax)/2;})
      .attr("dy", ".35em")
	   .attr("text-anchor", "start")
      .text(function(d) { return getFixedLengthName(d.name, 30); })
	  //.text(function(d) { return d.name; })
      .style("fill-opacity", 1e-6)
	  // the following three lines of codes set the font size based on the length of the node text
	 /*.style("font-size", "1px")
	.each(getSize)
	.style("font-size", function(d) { return d.scale + "px"; })*/
	.style("font-size", "15px")
	.attr("class", "hyper").on("click", loadSpeeches)
	// only show complete category name on mouseover
	.on('mouseover', function(d){
		d3.select(this).text(function(d) { return d.name; });
		//console.log(d3.select(this));
		})
    .on('mouseout', function(d){
	  d3.select(this).text(function(d) { return getFixedLengthName(d.name, 30); });
    });

// compute font size for node
function getSize(d) {
  var bbox = this.getBBox(),
      cbbox = this.parentNode.getBBox(),
	  //scale = (horizontalNodeDist-getWidth(d, importanceMin, importanceMax))/bbox.width;
	  scale = (horizontalNodeDist-maxNodeWidth)/bbox.width;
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
	.attr("style", function(d) {return pathStrokeWidth(d);})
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
	function circle(d, min, max) {// radius = d.importance, center = 0
		radius = getWidth(d, min, max)/2;
		return "M 0, 0 m -" + radius + ", 0 a " + radius + "," + radius + " 0 1,0 " + radius*2 + ",0 a " + radius + "," + radius +" 0 1,0 -" + radius*2 + ", 0";
	}
	
	function square(d, min, max) {// side length = d.importance, center = 0
		sideLength = getWidth(d, min, max)/2;
		return "M -" +sideLength +" 0 v " + sideLength + " h " + 2*sideLength + " v -" + 2*sideLength + " h -"+ 2*sideLength + " Z";
	}
	
	// converts recency score to hex color
	function getColor(d, min, max) {
		var p = mapIntoMinMax((d.recency), min, max);
		//console.log("p for color" + p);
		return color(p);
		//TODO should depend on d.recency
		//return "#ff0000";
	}
	
	function getWidth(d, min, max) {
		//console.log("get width");
		//console.log(d);
		// scale d.importance into the min-max range and map it into the min-max width range
		var p = mapIntoMinMax((d.importance), min, max),
		//TODO map logarithmically?
			width = (maxNodeWidth-minNodeWidth) * p + minNodeWidth;
		return width;
		
	}
	
	// returns the percentage of the value in the range of min-max
	// e.g. if min=2, max=6, mapIntoMinMax(3) = 0.25
	function mapIntoMinMax(value, min, max) {
		if (min == max) {
			return 1.0;
		}
		return (value - min)/(max-min);
	}
 
 //TODO update color + size of complete tree
	var nodePaths = vis.selectAll('path.hyper');
	var merged = [].concat.apply([], nodePaths);
	//console.log("nodes");
	//console.log(merged);
	nodePaths.style("fill", function(d) { 
		return getColor(d, recencyMin, recencyMax); 
	}); //TODO update size?
	//.attr("d", 
	// leaf nodes are squares, inner nodes are circles, need to check for d.children and d._children
	//	function(d) { return (d.type == "non-terminal") ?  circle(d, importanceMin, importanceMax) : square(d, importanceMin, importanceMax); });
}

function getChildren( request) {
				return $.ajax( {
					url: "http://u027720.hum.uva.nl:8080/flask/getsubnodes",
					data: "catid="+request,
					dataType: "json",
				} );
};

function getNEs( request, maxNumber = 100) {
				return $.ajax( {
					url: "http://u027720.hum.uva.nl:8080/flask/getsubents",
					data: {catid: request, size: maxNumber},
					dataType: "json",
				} );
};

function getSpeeches( request, maxNumber=100) {
				return $.ajax( {
					url: "http://u027720.hum.uva.nl:8080/flask/getsubspeech",
					data: {entid: request, size: maxNumber},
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

function getNumEntities( catId) {
				return $.ajax( {
					url: "http://u027720.hum.uva.nl:8080/flask/getentnum",
					data: {catid: catId},
					dataType: "json",
				} );
};


function getNumSpeeches( entId) {
				return $.ajax( {
					url: "http://u027720.hum.uva.nl:8080/flask/getspeechnum",
					data: {entid: entId},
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
		console.log(newChildren);
		// retrieve children
			//  assigns the data to a hierarchy using parent-child relationships

		var newnodes = tree.nodes(newChildren).reverse();
		tree(newnodes);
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
	
		function loadSpeeches(d) {
			console.log("load speeches for " + d.id);
		if (  d.id != currentCategory) {
		// remove the old terms (all childs of the accordion)
		var accordion = $("#ResultsAccordion");
		$('div[name=NE]').remove();

		// fill with the new terms
		var id = 0;
		//TODO load NEs here
			//var accordion = $("#ResultsAccordion");
			$.when(getNEs(d.id, 10)).done(function(NEs){
				//console.log("requested NEs");
				//console.log(NEs);
				NEs.forEach(function (n) {
			//d.NEs.forEach(function(n) {
					//console.log("Add a NE entry" + n.name);
					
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
					$.when(getSpeeches(n.id, 10)).done(function(speeches){
						numDisplayedSpeeches[n.id] = speeches.length;
						
						//console.log("speeches");
						//console.log(speeches);
						//n.links.forEach(function (l) {
						speeches.forEach(function (l) {
							//console.log("Add a list entry" + l.name);
							var listEntry = $('<div />')
								.attr("class", "list-group-item");
							var listEntryLink = $('<a />')
							//TODO give some unique ids- don't need IDs?
							//.attr("id", l.name)
							.text(getFixedLengthName(l.title, 40) + " (" + l.frequency + ")")
							.on('mouseover', function(d){
								d3.select(this).text(function(d) { return l.title + " (" + l.frequency + ")"; });
								})
							.on('mouseout', function(d){
							  d3.select(this).text(function(d) { return getFixedLengthName(l.title, 40) + " (" + l.frequency + ")"; });
							})
							.attr('href', buildLink(l.id, n.name))
							.attr("target", "_blank"); // opens speech in new tab
							listEntry.append(listEntryLink);
							listGroup.append(listEntry);
							//list.append(listEntry)
						});
						// add load more button if necessary
						$.when(getNumSpeeches(n.id)).done(function(num) {
							console.log("num speeches " + num);
							if (num > numDisplayedSpeeches[n.id]) {
								//add load more button
								var listEntryLoadMore = $('<button> Load more speeches</button>')
									.attr("class", "list-group-item info list-group-item-action")
									.on("click", function() { loadMoreSpeeches(n.id)});
								listGroup.append(listEntryLoadMore);
							}
						});						
					});
				

						
				// append this NE to the accordion		
				accordion.append(NE.append(collapsible.append(listGroup)));
				// increment collapsible ID
				id++;
			
				});
				numDisplayedEntities = id;
				//TODO determine whether load more button or not
				$.when(getNumEntities(d.id)).done(function(num) {
					console.log("num entities " + num + " displayed "+ numDisplayedEntities);
					if (num > numDisplayedEntities) {
						//TODO add more button
						var loadMoreNEs = $('<button> Load more entities </button>')
							.attr("name", "loadMore") // each name should only occur once
							.attr("class", "panel panel-info")
							.attr("type", "button")
							.on("click", function() {loadMoreEntities(d.id)});
					}
					accordion.append(loadMoreNEs);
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
				
				//safe the currentCategory so we don't have to load it again if node is clicked again immediatly afterwards
				currentCategory = d.id;
	}
	
	function loadMoreSpeeches(entity) {
		console.log("load more speeches for");
		console.log(entity);
	}
	
		
	function loadMoreEntities(category) {
		console.log("load more entities for");
		console.log(category);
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
				console.log("rawscore " + score.rawscore);
				if (score.rawscore > 0) {
					//TODO log here also good?
					//strokeWidth = score.rawscore*Math.pow(10,4);
					strokeWidth = score.rawscore;
					console.log("stroke width: " + strokeWidth);
					//return "stroke-width: " +strokeWidth +"px";
					//return "stroke-width: " +20+"px";
					strokeWidth = score.rawscore;
				}
			});
		}
		return "stroke-width: "+strokeWidth + "px";

	}
	
	/*
	cuts name to speficied number of characters and returns "name[:length]..."
	*/
	function getFixedLengthName(name, length) {
		if (name.length > length) {
			return name.substring(0, length) + "...";
		}
		else {
			return name;
		}
	}
});
