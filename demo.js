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
	var minPathThickness=1.
		maxPathThickness=25;
	var POV = urlParam('POV') != '' ?  urlParam('POV') : "Europese_Unie";
	var searchText = "";
	// keeps the category id to which the currently loaded speeches belong
	var currentCategory = "",
		numDisplayedEntities = 0, //stores how many entities are currently stored for the "load more" functionality
		numDisplayedSpeeches = {}, // for every entity stores the number of loaded speeches and number of max. speeches
		defaultNumDisplayedEntities = 25, // control how many entities/ speeches are loaded initially and are loaded by one click on "load more"
		defaultNumDisplayedSpeeches= 25,
		entSelectorNrs = {}, // stores the (number) id for every entity that is currently displayed (because the entity ids sometimes cannot be used as jquery selector)
		linkCounter = 0, // be able to identify the links via a unique id
		linkIds = {}
	// node colors
	var color = d3.scale.quantize();
	//var color = d3.scale.log();//quantize(); // does only work in d3.js v 4
	color.domain([0,1]);
	color.range(['#fed976','#feb24c','#fd8d3c', '#f03b20', '#bd0026', '#800026']);

	// node sizes
	var minNodeWidth = 8,
		maxNodeWidth = 45; //maximum side length of square nodes /diameter of circles	
							
	//console.log("Parameters: POV: " + POV);

	/** loading screen appears while ajax calls that take more than 1s **/
	var $loader = $("#load"), timer;
	$loader.hide()
    $(document).ajaxStart(function()
    {
        timer && clearTimeout(timer);
        timer = setTimeout(function()
        {
            $loader.show();
        },
        1000);
    })
    $(document).ajaxStop(function()
    {
        clearTimeout(timer);
        $loader.hide();
    });
	
	
	// ***** process user input from search text entry box ****
	$(document).on('click', 'form[role="search"] button[type="submit"]', function(event) {
		event.preventDefault();
		var form = $(this).closest('form'),
			input = form.find('input');
		searchText = input.val();
		form.addClass('active');
		console.log("searched text: " + input.val());

		// set the path stroke widths
		setPathStrokeWidths(searchText);
	});

	
	//*** sidebar with entities/debates ***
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
	var resultsAccordionHeight = h - $('#panelHeading').outerHeight();
	$('#ResultsAccordion').attr("style", "overflow-y: auto; max-height: " + resultsAccordionHeight +"px");

	
	/**** draw the tree **/	
	var m = [10, 30, 10, 30],//margins for tree inside svg
		// make svg full width
		w = $("#rowNoGutter").innerWidth()-40, // default padding of col class is 15 px left and right
		h = $(window).height() - 140,
		i = 0,
		root;
	
	var tree = d3.layout.tree()
		.nodeSize([maxNodeWidth, maxNodeWidth])
		//.size([h, w])
		;

	var diagonal = d3.svg.diagonal()
		.projection(function(d) {return [d.y, d.x]; });


	var vis = d3.select("#treeContainer").append("svg:svg")
		.attr("id", "svg")
		.attr("class","svg_container")
		.attr("width", w)
		.attr("height", h)
		.style("overflow", "scroll")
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

		// not needed at the moment because root has no children to display
	  function toggleAll(d) {
		if (d.children) {
		  d.children.forEach(toggleAll);
		  toggle(d);
		}
	  }

	  // Initialize the display to show a few nodes -> does not work if only load the root node
	  //root.children.forEach(toggleAll);
	  //toggle(root.children[1]);
	  //toggle(root.children[1].children[2]);
	  //toggle(root.children[9]);
	  //toggle(root.children[9].children[0]);

	  update(root);

	});

	var idCounters = {}

	function update(source) {
		//console.log("update on "+ source.name);
		//console.log(source);
		var duration = d3.event && d3.event.altKey ? 5000 : 500;

		// Compute the new tree layout.
		nodes = tree.nodes(root).reverse();

		var horizontalNodeDist = 260;

		// Normalize for fixed-depth.
		nodes.forEach(function(d) { d.y = d.depth * horizontalNodeDist; });

		// Update the nodes…
		var node = vis.selectAll("g.node")
		  .data(nodes, function(d) {
			  //TODO wanted to give nodes unique id that are unique 
			  // with respect to the catId (it can happen that a category has two parents that are on the same level)
			  // but the id should not change when new children are introduced "above" the node
			  // (i.e. cannot use a counter that increments because the nodes are counted depth-first)
			  /*if (!(d.depth in idCounters)) {
				  idCounters[d.depth] = 0;
			  }
			  var newId = d.id;
			  if (d.parent) {
				  newId += d.parent.id;
			  }
			  console.log(d.id + " " + newId);*/
			  
			  return d.id;
		  })
		  .attr("catId", function(d) {return d.id;});
		
		var recencyMin = Math.min.apply(Math, nodes.map(function(d){return (d.recency);})),
			recencyMax = Math.max.apply(Math, nodes.map(function(d){return (d.recency);})),
			importanceMin = Math.min.apply(Math, nodes.map(function(d){return (d.importance);})),
			importanceMax = Math.max.apply(Math, nodes.map(function(d){return (d.importance);}));
		//console.log(recencyMin, recencyMax, importanceMin, importanceMax);

		// Enter any new nodes at the parent's previous position.
		var nodeEnter = node.enter().append("svg:g")
		  .attr("class", "node")
		  .attr("transform", function(d) { return "translate(" + source.y0 + "," + source.x0 + ")"; });

		// shape of the nodes
		nodeEnter.append("path")
		  // toggle if clicked on circle/square
		.attr("class", "hyper").on("click", function (d) { 
				if (d.type == "non-terminal") {
					toggle(d);}})
		.attr("d", 
		// leaf nodes are squares, inner nodes are circles
			function(d) { return (d.type == "non-terminal") ?  circle(d, importanceMin, importanceMax) : square(d, importanceMin, importanceMax); })
		.style("fill", function(d) { return getColor(d, recencyMin, recencyMax); })
		// only have pointer cursor for inner nodes, leaf nodes cannot be expanded further
		.style("cursor", function (d) {return (d.type == "non-terminal") ? "pointer" : "default";});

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
		// have fixed font-size and cut-off text that is too long
		.style("font-size", "15px")
		.attr("class", "hyper").on("click", function(d) {loadEntities(d.id);})
		// only show complete category name on mouseover
		.on('mouseover', function(d){
			d3.select(this).text(function(d) { return d.name; });
			})
		.on('mouseout', function(d){
		  d3.select(this).text(function(d) { return getFixedLengthName(d.name, 30); });
		});

		// compute font size for node
		/*function getSize(d) {
		  var bbox = this.getBBox(),
			  cbbox = this.parentNode.getBBox(),
			  //scale = (horizontalNodeDist-getWidth(d, importanceMin, importanceMax))/bbox.width;
			  scale = (horizontalNodeDist-maxNodeWidth)/bbox.width;
			  // set maximum font size to 18 px and min font size to 8 px
		  d.scale = Math.max(Math.min(18, scale), 8);
		}	 */

		// Transition nodes to their new position.
		var nodeUpdate = node.transition()
		  .duration(duration)
		  .attr("transform", function(d) { console.log(d.id + " " + d.x +" " + d.y); return "translate(" + d.y + "," + d.x + ")"; });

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
		  .data(tree.links(nodes), function(d) { 
		  return d.target.id; });

		// Enter any new links at the parent's previous position.
		link.enter().insert("svg:path", "g")
		  .attr("class", "link")
		  // set the link ids
		  .attr("id", function(d){
			  // assign id to this link
			  linkIds[d.target.id] = linkCounter;
			  linkCounter++;
			  return ("link" + (linkCounter-1))})
		  .attr("d", function(d) {
			var o = {x: source.x0, y: source.y0};
			return diagonal({source: o, target: o});
		  })
		.transition()
		  .duration(duration)
		  .attr("d", diagonal);

		// set style of links according to importance of the target node for search term
		setPathStrokeWidths(searchText);
		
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
		  .remove();

		// Stash the old positions for transition.
		nodes.forEach(function(d) {
		d.x0 = d.x;
		d.y0 = d.y;});
	 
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
		}
		
		function getWidth(d, min, max) {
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
	 
		//update color of complete tree
		//TODO update size: this is difficult because the complete drawing depends on the node sizes
		var nodePaths = vis.selectAll('path.hyper');
		//var merged = [].concat.apply([], nodePaths);
		//console.log("nodes");
		//console.log(merged);
		nodePaths.style("fill", function(d) { 
			return getColor(d, recencyMin, recencyMax); 
		});
	}

	/** ajax calls to get info from server **/
	function getChildren( request) {
					return $.ajax( {
						url: "http://u027720.hum.uva.nl:8080/flask/getsubnodes",
						data: "catid="+request,
						dataType: "json",
					} );
	};

	function getNEs( request, maxNumber = defaultNumDisplayedEntities) {
					return $.ajax( {
						url: "http://u027720.hum.uva.nl:8080/flask/getsubents",
						data: {catid: request, size: maxNumber},
						dataType: "json",
					} );
	};

	function getSpeeches( request, maxNumber=defaultNumDisplayedSpeeches) {
					return $.ajax( {
						url: "http://u027720.hum.uva.nl:8080/flask/getsubspeech",
						data: {entid: request, size: maxNumber},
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

	// Toggle (display or hide) children.
	function toggle(d) {
		//console.log("toggle");
		//console.log(d);
		
		// hide the children
		if (d.children) {
		  console.log("children hidden");
		d._children = d.children;
		d.children = null;
		
		update(d);
		}
		// make children that are already loaded visible
		else if (d._children){
			  console.log("children displayed");
			d.children = d._children;
			d._children = null;
			
			update(d);
		 }
		// only retrieve children if we haven't already
		else {
			$.when(getChildren(d.name.replace(/ /g, "_"))).done(function(newChildren){
				console.log("new children");
				console.log(newChildren);
				// retrieve children
				var newnodes = tree.nodes(newChildren).reverse();
				tree(newnodes);
				d.children = newnodes[0];
				//console.log("update on children");
				update(d);
			});
		}
	}
	
	/* loads the entities for a given catId */
	function loadEntities(catId, startFromEnt = 0) {
		//console.log("load entities for " + catId);
		// load new entities if a new category was selected or we want more entities for this category
		if (  (catId != currentCategory) || (startFromEnt != 0)) {
			var accordion = $("#ResultsAccordion");
			
			// only remove the old terms if we query the entities for a new category
			if (catId != currentCategory) {
				// remove the old terms (all childs of the accordion)
				$('div[name=NE]').remove();
				$('#loadMoreNEs').remove();
				entSelectorNrs = {}
			}

		// fill with the new terms
		var id = startFromEnt;
		$.when(getNEs(catId, startFromEnt+ defaultNumDisplayedEntities)).done(function(NEs){
			//console.log("requested NEs");
			//console.log(NEs);
			//TODO remove .slice(startFromEnt) if the query allows to just load entities from number a to b
			NEs.slice(startFromEnt).forEach(function (n) {
				var NE = $('<div />')
					.attr("id", "NE" + id)
					.attr("name", "NE")
					.attr("class", "panel panel-default panel-no-top-margin")
					.on('shown.bs.collapse', function (e) {
						loadSpeechesForEntity(n.id, n.name);
					})
					// toggle the panel by clicking on its head
					.attr("data-toggle", "collapse")
					.attr("data-target", "#"+"collapsible"+id)
					.attr("style", "cursor: pointer");
					
				var numSpeeches = $('<a />')
					.attr("class", "btn disabled btn-default btn-sm pull-right outline numspeeches")
					.attr("id", "numSpeeches"+id);
				
				NE.append(numSpeeches);
				
				entSelectorNrs[n.id] = id;
					
				//content of NE heading - text of NE
				var a = $('<a />')
				.text(n.name)
				//use following three lines if want to toggle only on click on link
				//.attr('href', "#"+"collapsible"+id)// reference to the item that contains the list
				//.attr("data-toggle", "collapse")
				//.attr("data-parent", "#accordion")
				;
					
				var NE_heading = $('<div />')
					.attr("class", "panel-heading")
					.append(a);
			
				NE.append(NE_heading);
				
				// this is the collapsible list
				var collapsible = $('<div />')
					.attr("id", "collapsible"+id)
					.attr("class", "panel-collapse collapse");
				
				var listGroup = $('<div />')
					.attr("class", "list-group");
				
				// append this NE to the accordion		
				accordion.append(NE.append(collapsible.append(listGroup)));
			
				// get the number of speeches for this entity
				$.when(getNumSpeeches(n.id)).done(function(numSpeeches) {
					d3.select("#numSpeeches"+entSelectorNrs[n.id]).text(numSpeeches);
					d3.select("#numSpeeches"+entSelectorNrs[n.id]).attr("numspeeches", numSpeeches);							
				});
				// increment collapsible ID
				id++;
			});
			//TODO change later if only load extra NEs
			numDisplayedEntities = NEs.length;
			
			//determine whether to display the load more button or not
			$.when(getNumEntities(catId)).done(function(num) {
				//console.log("num entities " + num + " displayed "+ numDisplayedEntities);
				if (num > numDisplayedEntities) {
					
					var loadMoreNEsButton = $('<div />')
					.attr("id", "loadMoreNEs")
					.attr("name", "loadMoreNEs") // each name should only occur once
					.attr("class", "panel panel-info panel-no-top-margin")
					.attr("style", "cursor: pointer");
				
				var a = $('<div />')
				.text("Load more entities")
				.on("click", function() {loadMoreEntities(catId)});
					
				var loadMoreNEs_heading = $('<div />')
					.attr("class", "panel-heading")
					.append(a);
			
				loadMoreNEsButton.append(loadMoreNEs_heading);
				}
				accordion.append(loadMoreNEsButton);
			});
			
		});
		
		// if the side panel was collapsed, open it
		if ( $("#sidePanel" ).is( ":hidden" )) {
			openSidePanel();
		};
		}
				
		//save the currentCategory so we don't have to load it again if node is clicked again immediatly afterwards
		currentCategory = catId;
	}
	
	/* loads the speeches for a given entity */
	function loadSpeechesForEntity(entId, entName, startFromSpeech=0){
		//console.log("load speeches for entity " + entId + " start from " + startFromSpeech);
		// this is the element to append the speeches to
		var listGroup = d3.select("#NE"+entSelectorNrs[entId]).select(".list-group");
		//console.log("list group");
		//console.log(listGroup);
		// remove the old load more button (if there was one)
		listGroup.select("#loadMoreSpeeches").remove();
		
		// id of first newly added speech is 0 if no speeches were loaded before
		var speechId = startFromSpeech;
		$.when(getSpeeches(entId, startFromSpeech + defaultNumDisplayedSpeeches)).done(function(speeches){
			
			//TODO change if can query only the new speeches to display then do it like this:
			//numDisplayedSpeeches[entId] = startFromSpeech + speeches.length;
			numDisplayedSpeeches[entId] = speeches.length;
			
			//console.log("speeches");
			//console.log(speeches);
			speeches.slice(startFromSpeech).forEach(function (l) {
				
				//console.log("Add a list entry" + l.name);
				var listGroupItem = listGroup.append("div")
					.attr("class", "list-group-item nopadding clearfix")
					.attr("id", "speech" + speechId);
				
				var infoButtons = listGroupItem.append("span")
						.attr("class", "pull-left");
						
				infoButtons.append("a")
						.attr("class", "btn disabled btn-default btn-sm outline entfreq")
						.text(l.frequency);
				
				//TODO later on move right of text?
				infoButtons.append("a")
						.attr("class", "btn disabled btn-default btn-sm outline date")
						.text(l.date);
				
				
				listGroupItem.append("a")
					.attr("class", "speechName inline")
					.text(getFixedLengthName(l.title, 40))
					.on('mouseover', function(d){
						d3.select(this).text(function(d) { return l.title; });
						})
					.on('mouseout', function(d){
					  d3.select(this).text(function(d) { return getFixedLengthName(l.title, 40); });
					})
					.attr('href', buildLink(l.id, entName))
					.attr("target", "_blank") // opens speech in new tab
					.on("click", function(event) {
						// go to the link
						//window.location = this.href;
						// just for logging purposes: send link to server
						var sendLink = $.ajax( {
						url: "http://u027720.hum.uva.nl:8080/flask/getspeechcontent",
						data: {link: this.href},
						} );
						$.when(sendLink).done(function(result) {console.log(result);});
							
					});
					
				speechId ++;
				
			});
			// add load more speeches button if necessary
			//console.log(d3.select("#NE"+entSelectorNrs[entId]));
			var numSpeeches = d3.select("#numSpeeches"+entSelectorNrs[entId]).attr("numspeeches");
			//console.log("num speeches " + numSpeeches);
			if (numSpeeches > numDisplayedSpeeches[entId]) {
				//add load more button
				listGroup.append("div")
					.attr("id", "loadMoreSpeeches")
					.text("Load more debates")
					.attr("style", "cursor: pointer")
					.attr("class", "list-group-item list-group-item-info list-group-item-action")
					.on("click", function() { loadMoreSpeeches(entId, entName)});
			}					
		});
	}
	
	/* creates the link to a speech */
	function buildLink(speechId, entity) {
		// target pattern: http://resolver.politicalmashup.nl/debateid?view=html&q="entityname"#speechid
		var delimiter = '.',
			end = 5,
			split = speechId.split(delimiter),
			debateId = split.slice(0, end).join(delimiter);
		//console.log(debateId, speechId);
		return "http://resolver.politicalmashup.nl/"+debateId+"?view=html&q="+entity+"#"+speechId;
	}
	
	function loadMoreSpeeches(entId, entName) {
		//console.log("load more speeches for" + entId + " already displayed " + numDisplayedSpeeches[entId]);
		
		var startFrom = numDisplayedSpeeches[entId];
		loadSpeechesForEntity(entId, entName, startFrom);
		
	}
	
		
	function loadMoreEntities(catId) {
		// remove the load more button
		d3.select("#loadMoreNEs").remove();
		// load the additional entities + their speeches
		loadEntities(catId, numDisplayedEntities);
	}
	
	/* sets the thickness of the paths/links between the nodes */
	function setPathStrokeWidths(searchText) {		
		if (searchText != "") {
			//collect all target ids to be able to request them in the ajax query
			var targetIds = [];
			d3.select("#treeContainer").select("#svg").selectAll("path.link").attr("id", function(d) {targetIds.push(d.target.id); return this.id;});

			var scoresRequest = $.ajax( {
				url: "http://u027720.hum.uva.nl:8080/flask/dosearch",
				data: {query: searchText, catid: targetIds.join("|")},
				dataType: "json",
			});
		
			$.when(scoresRequest).done(function (scores) {
				targetIds.forEach(function(id) {
					console.log("query search score for searchText" + searchText + " catId " + id);
					//TODO check which score to use
					var score = scores[id].normalizedscore,
						strokeWidthValue;
						console.log("score for " + id);
						console.log(scores[id]);
						strokeWidthValue = Math.min((score*maxPathThickness*2)+minPathThickness, maxPathThickness);
					if (score == 0) {
						// link ids = link+target.name
						d3.select("#link"+linkIds[id]).attr("style", "stroke: " + "#ddd");
					}
					// set the new path thickness
						d3.select("#link"+linkIds[id]).attr("style", "stroke-width: " + strokeWidthValue + "px");
				});
			});
		
		}
		// no search text, set stroke widths to default
		else {
			d3.select("#treeContainer").select("#svg").selectAll("path.link").attr("style", "stroke-width: " + minPathThickness + "px");
		}
	}
	
	/* cuts name to speficied number of characters and returns "name[:length]..." */
	function getFixedLengthName(name, length) {
		if (name.length > length) {
			return name.substring(0, length) + "...";
		}
		else {
			return name;
		}
	}
});
