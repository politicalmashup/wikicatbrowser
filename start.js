var POV="";

$(document).ready(function(){


$( "#autocomplete" ).autocomplete({
	source : function( request, response ) {
				if ( this.xhr ) {
					this.xhr.abort();
				}
				this.xhr = $.ajax( {
					url: "http://u027720.hum.uva.nl:8080/flask/getcats",
					data: "substr="+request.term.replace(/ /g, "_"), // request = {term: request text from input}
					dataType: "json",
					success: function( data ) {
						response( data );
					},
					error: function() {
						response( [] );
					}
				} );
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

});






