var POV="";

$(document).ready(function(){
$("#table").hide();

	/** loading while ajax calls **/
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

$( "#autocomplete" ).autocomplete({
	source : function( request, response ) {
				if ( this.xhr ) {
					this.xhr.abort();
				}
				this.xhr = $.ajax( {
					url: "http://u027720.hum.uva.nl:8080/flask/getcats",
					data: "substr="+request.term, // request = {term: request text from input}
					dataType: "json",
					success: function( data ) {
						response( data );
					},
					error: function() {
						response( [] );
					}
				} );
				// also set POV if user does not select an entry but the entered text is a valid category id
				var requestCat = request.term.replace(/ /g, "_");
				$.when(getCatInfo(requestCat)).done(function(catId){
					if (catId != null) {
						POV = requestCat;
					}
				});
			},
  select: function( event, ui ) {
	if (ui.item == null) {
		POV = "";
	}
	// directly open new page if POV is selected
	else {
		POV = ui.item.value.replace(/ /g, "_");
		openDemo();
	}
	//console.log(POV)
	}
});

            // capture keypresses - open demo for enter
            $( "#autocomplete" ).bind( 'keypress', function ( event ) {
                // enter was pressed
                if ( event.keyCode == 13 ) {
					// very important, otherwise page is reloaded!
					event.preventDefault();
                    openDemo();
                }
            });

            function openDemo() {
				// POV missing -> show modal
				if (POV=="") {
					$('#myModal').modal('show');
				}
				// load demo page
				else {
					window.location.href = "demo.html?POV="+POV;
				}
            };

$('#openDemoButton').click(function() {
	openDemo();
});

$('#openDefaultDemoButton').click(function() {
	window.location.href = "demo.html?POV=Europese_Unie";
});

// search for categories that have score > 0 for this term
	$( "#search-input" ).submit(function (event){
		console.log("submit");
		event.preventDefault();
		//console.log( $('#search').val());
				return $.ajax( {
					url: "http://u027720.hum.uva.nl:8080/flask/dosearchstart",
					data: "query="+ $('#search').val(),
					dataType: "json",
					success: function(data){
						createTableBody(data.slice(0, 100));
					}
				});
	});
	
	/*$( "#search-input" ).change(function (event){
		//TODO check if this works alright
		console.log("select action");
		if ($('#search').val() != "") {
			$( "#search-input").submit();
		}
	});*/
	
	// submit search by clicking on search-icon button
	$( "#submitSearchButton").click( function (){
		console.log("clicked");
		$( "#search-input" ).submit();
	});
	
	function createTableBody(searchResults) {
		// display error modal if no search results were found
		if (searchResults.length == 0) {
			$("#modalNoSearchResults").modal('show');
		}
		else {
		console.log("create table body");
		
		// remove old entries
		d3.select("#table").select('tbody').remove();
		table = d3.select("#table");
		
		// create table body
		var tr = table.append('tbody')
			.selectAll('tr')
			.data(searchResults).enter()
			.append('tr')
			// open demo on click
				.on("click", function(result) {
					POV = result.catid;
					openDemo();
				})
			.style("cursor", "pointer");

		tr.append('td')
			.html(function(result) { return result.name; });
		tr.append('td')
			.html(function(result) { return result.entitynum; })
			.attr("class", "right-align-class");
		tr.append('td')
			.html(function(result) { return result.speechnum; })
			.attr("class", "right-align-class");
		
		$("#table").show();
		}

	}
});



