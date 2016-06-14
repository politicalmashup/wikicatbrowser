	
	var treeData;
	var margin = {top: 50, right: 120, bottom: 20, left: 120},
		width = 1000 - margin.right - margin.left,
		height = 500 - margin.top - margin.bottom;
		
	var i = 0,
		duration = 750,
		root;
	var tree = d3.layout.tree()
		.size([height, width]);
		//.size([$('#container').width(), $('#container').height()]);
		
	var diagonal = d3.svg.diagonal()
		.projection(function(d) { return [d.y, d.x]; });
	var svg = d3.select("#container").append("svg")
		.attr("width", 10*width + margin.right + margin.left)
		.attr("height", 3*height + margin.top + margin.bottom)
		//.attr("class", "tree")
		//.attr("width", 100)
		//.attr("height", 100)
		//.attr("viewBox", "0 0 "+ $('#container').width()+ " " +$('#container').height())
		//.attr("preserveAspectRatio", "none")
	  .append("g")
		.attr("transform", "translate(" + margin.left + "," + margin.top + ")");

	d3.json("mini.json", function(error, json) {
	  if (error) return console.warn(error);
	  treeData = json;
	  root = treeData[0];
	  root.x0 = height / 2;
	  root.y0 = 0;

	  function collapse(d) {
		if (d.children) {
		  d.all_children = d.children;
		  d._children = d.children;
		  d._children.forEach(collapse);
		  d.children = null;
		  d.hidden = true;
		}
	  }
		
	  root.all_children = root.children;
	  // sort children alphabetically - only works for top level for now
	  //root.children.sort(function(a, b) { return d3.ascending(a.name, b.name);});
	  root.children.forEach(collapse);
	  root.children.forEach(function(d) { d.hidden = false; });
	  root.hidden = false;
	  update(root);
	});
	d3.select(self.frameElement).style("height", "500px");

	function update(source) {
	  // Compute the new tree layout.
	  // sort the children (right now alphabetically, later according to recency/size)
	  tree.sort(function(a, b) { return d3.ascending(a.name, b.name);});
	  var nodes = tree.nodes(root).reverse(),
		  links = tree.links(nodes);
	  // Normalize for fixed-depth.
	  nodes.forEach(function(d) { d.y = d.depth * 180; });
	  // Update the nodes…

	  var node = svg.selectAll("g.node")
		  .data(nodes, function(d) { return d.id || (d.id = ++i); });
	  // Enter any new nodes at the parent's previous position.
	  var nodeEnter = node.enter().append("g")
		  .attr("class", "node")
		  .attr("transform", function(d) { return "translate(" + source.y0 + "," + source.x0 + ")"; })
		  .on("click", click);
	  nodeEnter.append("circle")
			.attr("r", function(d) { return d.value; })
			.style("stroke", function(d) { return d.type; })
			.style("fill", function(d) { return d.level; });
		  //.attr("r", 1e-6)
		  //.style("fill", function(d) { return d._children ? "lightsteelblue" : "#fff"; });
	  //nodeEnter.append("text")
		//  .attr("x", function(d) { return d.children || d._children ? (d.value + 4) * -1 : d.value + 4 })
		//  .attr("dy", ".35em")
		//  .attr("text-anchor", function(d) { return d.children || d._children ? "end" : "start"; })
		//  .text(function(d) { return d.name; })
		//  .style("fill-opacity", 1e-6);
		  //.attr("class", "hyper").on("click", clack);;
	  // Transition nodes to their new position.
	  nodeEnter.append("a")
		.attr("xlink:href", function(d) { return ; }).on("click", clack)
		//.on('mouseover', tip.show)
		//.on('mouseout', tip.hide)
		.append("text")
		.attr("class", "clickable")
		.attr("y", -2)
		.attr("x", function (d) { return d.children || d._children ? -10 : 10; })
		//.attr("text-anchor", function(d) { return d.children || d._children ? "end" : "start"; })
		.attr("text-anchor", "start")
		.text(function(d) { return d.name; });
	  var nodeUpdate = node.transition()
		  .duration(duration)
		  .attr("transform", function(d) { return "translate(" + d.y + "," + d.x + ")"; });
	  nodeUpdate.select("circle")
			.attr("r", function(d) { return d.value; })
			.style("stroke", function(d) { return d.type; })
			.style("fill", function(d) { return d.level; });

		  //.attr("r", 10)
		  //.style("fill", function(d) { return d.level; });
		  //.style("fill", function(d) { return d._children ? "lightsteelblue" : "#fff"; });
	  nodeUpdate.select("text")
		  .style("fill-opacity", 1);
		//.text(function(d) {alert(d.name); })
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
	  var link = svg.selectAll("path.link")
		  .data(links, function(d) { return d.target.id; });
	  // Enter any new links at the parent's previous position.
	  link.enter().insert("path", "g")
		  .attr("class", "link")
		  .attr("d", function(d) {
			var o = {x: source.x0, y: source.y0};
			return diagonal({source: o, target: o});
		  });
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
		d.y0 = d.y;
	  });
	}
	// Toggle children on click.
	function click(d) {
	  if (d.children) {
		d._children = d.children;
		d.children = null;
		if (d._children) {
			d._children.forEach(function(n) { n.hidden = true; });
		
			if (d.parent) {
				d.parent.children = d.parent.all_children;
				d.parent.children.forEach(function(n) {
					n.hidden = false;
				});
			}
		}
		// no children
	  } else {
		d.children = d._children;
		d._children = null;
		if (d.children) {
			d.children.forEach(function(n) { n.hidden = false; });
		
			if (d.parent) {
				d.parent.children = [d,];
				d.parent.children.filter(function(n) { return n !== d; }).forEach(function(n) {
					n.hidden = true;
				});
			}
		}
	  }
	  update(d);
	}