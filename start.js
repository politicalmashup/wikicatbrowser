var startYear=0,
	endYear=0
	defaultStartYear=1994,
	defaultEndYear=2013,
	defaultPOV = "Europese Unie",
	POV=""
	;

$(document).ready(function(){

//*** year pickers *//
$('#startPicker').datepicker( 
{
	format: "yyyy",
	startView: 2,
	minViewMode: 2,
	autoclose: true,
	startDate: new Date(defaultStartYear, 01, 01, 0, 0, 0, 0),
	endDate: new Date(defaultEndYear, 01, 01, 0, 0, 0, 0)
	/*
    format: "yyyy",
    startView: 2,
    minViewMode: 2
	*/
}).on("changeDate", function(ev){
		// get the entered year
		console.log(ev.date.getFullYear());
		startYear=ev.date.getFullYear();
		// set the end year as one more than the start year
		$('#endPicker').datepicker('setStartDate', (new Date(ev.date.getFullYear(), 01, 01, 0, 0, 0, 0)));
}).keyup(function(e) { // reset start Year and startDate of end year if content of datepicker is cleared
    if(e.keyCode == 8 || e.keyCode == 46) {
		startYear = 0;
       $('#endPicker').datepicker('setStartDate', (new Date(defaultStartYear, 01, 01, 0, 0, 0, 0)));
    }
});

$('#endPicker').datepicker( 
	
{
	format: "yyyy",
	startView: 2,
	minViewMode: 2,
	autoclose: true,
	startDate: new Date(defaultStartYear, 01, 01, 0, 0, 0, 0),
	endDate: new Date(defaultEndYear, 01, 01, 0, 0, 0, 0)

}).on("changeDate", function(ev){
		// get the entered year
		console.log(ev.date.getFullYear());
		endYear = ev.date.getFullYear();
		$('#startPicker').datepicker('setEndDate', (new Date(ev.date.getFullYear(), 01, 01, 0, 0, 0, 0)));
}).keyup(function(e) { // reset end Year and startDate of start year if content of datepicker is cleared
    if(e.keyCode == 8 || e.keyCode == 46) {
		endYear = 0;
       $('#startPicker').datepicker('setStartDate', (new Date(defaultEndYear, 01, 01, 0, 0, 0, 0)));
	}
 });

	/*
	button is triggered when start and/or end year were not specified
	-> loads demo page with defaults for the missing values
	*/
	$('#continueDefault').click(function() {
		/*TODO if user enters no POV and continues with default and also had no time span entered, default time span is loaded without
		asking him again -> ask again for time then?
		other possibility: implement different cases:
		no POV, no time
		POV, no time
		POV, only start time
		POV, only end time
		*/
		var currStartYear = startYear,
			currEndEYear = endYear;
		if (currStartYear == 0) {
			currStartYear = defaultStartYear;
		}
		if (endYear == 0) {
			currEndYear = defaultEndYear;
		}
		window.location.href = "demo.html?start="+currStartYear+"&end="+currEndYear+"&POV="+POV;
	});

});


var myApp = angular.module('POVEntry', [])
.directive('tagManager', function() {
    return {
        restrict: 'E',
        scope: {
          tags: '=',
          autocomplete: '=autocomplete'
        },
		template: '<div class="input-group"><input type="text" class="form-control" placeholder="Europese Unie" ng-model="POV"/> ' +
            '<span class="input-group-btn"><a class="btn btn-info active" ng-click="openDemo()">'+
			'<span class="glyphicon glyphicon-search"></span></a></span></div>',
        link: function ( $scope, $element ) {
            
      		var input = angular.element($element).find('input');
			//TODO somehow the autocomplete only starts if a first letter was entered for the first time, not if nothing is entered
			// after something has been entered and the box is cleared again, autocomplete also starts from the empty box
			//TODO also autocomplete only accepts text that is selected via select and not just entered
      		// setup autocomplete
      		if ($scope.autocomplete) {
              $scope.autocompleteFocus = function(event, ui) {
				console.log("autocomplete was called");
                input.val(ui.item.value);
                return false;
              };
              $scope.autocompleteSelect = function(event, ui) {
				console.log("autocomplete select was called");
                $scope.POV = ui.item.value;
				POV = $scope.POV;
                //$scope.$apply( $scope.add );
                
                return false;
              };
              $($element).find('input').autocomplete({
                    minLength: 0,
                    source: function(request, response) {
                      var item;
                      return response((function() {
                        var _i, _len, _ref, _results;
                        _ref = $scope.autocomplete;
                        _results = [];
                        for (_i = 0, _len = _ref.length; _i < _len; _i++) {
                          item = _ref[_i];
                          if (item.toLowerCase().indexOf(request.term.toLowerCase()) !== -1) {
                            _results.push(item);
                          }
                        }
                        return _results;
                      })());
                    },
                    focus: (function(_this) {
                      return function(event, ui) {
                        return $scope.autocompleteFocus(event, ui);
                      };
                    })(this),
                    select: (function(_this) {
                      return function(event, ui) {
                        return $scope.autocompleteSelect(event, ui);
                      };
                    })(this)
                  });
            }	
                  

             // adds the new tag to the array
            $scope.openDemo = function() {
				if (POV == "") {
					openModal('POVMissing');
				}
				else if ((startYear == 0) && (endYear == 0)) {
					openModal('bothMissing');
				}
				else if (startYear == 0) {
					openModal('startMissing');
				}
				else if (endYear == 0) {
					openModal('endMissing');
				}
				else {
					window.location.href = "demo.html?start="+startYear+"&end="+endYear+"&POV="+$scope.POV;
				}
            };
            
            
            // capture keypresses
            input.bind( 'keypress', function ( event ) {
                // enter was pressed
                if ( event.keyCode == 13 ) {
					// very important, otherwise page is reloaded!
					event.preventDefault();
                    $scope.$apply( $scope.openDemo );
                }
				//TODO does not work yet
				// reset POV if field is cleared
				else if (event.keyCode == 8  || event.keyCode == 46 ) {
					POV = "";
					console.log(POV);
				}
            });
        }
    };
})

.controller('POVEntryControl', function ( $scope ) {
    $scope.allTags = [ 'Europese Unie', 'Interesting Term', 'World Peace', 'directive', 'edit', 'label', 'modal', 'close', 'button', 'grid', 'javascript', 'html', 'badge', 'dropdown'];
	
	});

function openModal(state) {
	if (state=="POVMissing") {
		$('#myModal').find('p').html("You have not entered a point of view for the data.");
		$('#myModal').find('#continueDefault').html("Load data from point of view \""+ defaultPOV +"\"");
	}
	else if (state=="bothMissing") {
		$('#myModal').find('p').html("You have not entered a timespan for the data.");
		$('#myModal').find('#continueDefault').html("Load data from complete time span (" + defaultStartYear + " - " + defaultEndYear + ")");
	}
	else if (state=="startMissing") {
		$('#myModal').find('p').html("You have not entered a start year.");
		$('#myModal').find('#continueDefault').html("Load data from " + defaultStartYear + " until " + endYear);
	}
	else if (state=="endMissing") {
		$('#myModal').find('p').html("You have not entered an end year.");
		$('#myModal').find('#continueDefault').html("Load data from " + startYear + " until " + defaultEndYear);
	}
	$('#myModal').modal('show'); 
}





