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
			currEndYear = endYear;
		if (currStartYear == 0) {
			currStartYear = defaultStartYear;
		}
		if (endYear == 0) {
			currEndYear = defaultEndYear;
		}
		window.location.href = "demo.html?start="+currStartYear+"&end="+currEndYear+"&POV="+POV;
	});

});


 var POVInput = angular.module('POVInput', ['ngMaterial', 'ngMessages', 'material.svgAssetsCache'])
    .controller('POVInputCtrl', DialogCtrl);

  function DialogCtrl($q, $scope) {
    var self = this;
	//self.parent =  angular.element(document.body);
    // list of `state` value/display objects
    self.states = loadAll();
    self.querySearch = querySearch;
	self.selectedItemChange = selectedItemChange;
    self.searchTextChange = searchTextChange;

    // ******************************
    // Template methods
    // ******************************

	/*
    self.cancel = function($event) {
      $mdDialog.cancel();
    };
    self.finish = function($event) {
      $mdDialog.hide();
    };
*/
	 $scope.submit = function() {
		openDemo();
	}
    // ******************************
    // Internal methods
    // ******************************

    /**
     * Search for states... use $timeout to simulate
     * remote dataservice call.
     */
    function querySearch(query) {
      return query ? self.states.filter(createFilterFor(query)) : self.states;
    }
	
	function searchTextChange(text) {
        console.log('Text changed to ' + text);
    }

    function selectedItemChange(item) {
		if (typeof item == 'undefined') {
			console.log("undefined");
			POV = "";
		}
		else {
			console.log('Item changed to ' + item.display);
			POV = item.display;
		}
        //self.selectedItem3 = item;
        
    }

    /**
     * Build `states` list of key/value pairs
     */
    function loadAll() {
      var allStates = 'Europese Unie, World Peace, Some search term';

	// splits with comma
      return allStates.split(/, +/g).map(function(state) {
        return {
          value: state.toLowerCase(),
          display: state
        };
      });
    }

    /**
     * Create filter function for a query string
     */
    function createFilterFor(query) {
      var lowercaseQuery = angular.lowercase(query);

      return function filterFn(state) {
        return (state.value.indexOf(lowercaseQuery) === 0);
      };

    }
  }

function openContinueModal(state) {
	if (state=="POVMissing") {
		$('#continueModal').find('p').html("You have not entered a point of view for the data.");
		$('#continueModal').find('#continueDefault').html("Load data from point of view \""+ defaultPOV +"\"");
	}
	else if (state=="bothMissing") {
		$('#continueModal').find('p').html("You have not entered a timespan for the data.");
		$('#continueModal').find('#continueDefault').html("Load data from complete time span (" + defaultStartYear + " - " + defaultEndYear + ")");
	}
	else if (state=="startMissing") {
		$('#continueModal').find('p').html("You have not entered a start year.");
		$('#continueModal').find('#continueDefault').html("Load data from " + defaultStartYear + " until " + endYear);
	}
	else if (state=="endMissing") {
		$('continueModal').find('p').html("You have not entered an end year.");
		$('#continueModal').find('#continueDefault').html("Load data from " + startYear + " until " + defaultEndYear);
	}
	$('#continueModal').modal('show'); 
}

function openMissingInfoModal(state) {
		if (state=="POVStartMissing") {
		$('#missingInfoModal').find('p').html("Please provide a point of view and an end year to explore the data.");
	}
	else if (state=="POVEndMissing") {
		$('#missingInfoModal').find('p').html("Please provide a point of view and a start year to explore the data.");
	}
	else if (state=="allMissing") {
		$('#missingInfoModal').find('p').html("Please provide a point of view and a daterange to explore the data.");
	}
	$('#missingInfoModal').modal('show'); 
}

function openDemo() {
	// too much missing info, no default loading possible
		if ((POV == "") && (startYear == 0) && (endYear == 0)) {
			openMissingInfoModal("allMissing");
		}
		else if ((POV == "") && (endYear == 0)) {
			openMissingInfoModal("POVEndMissing");
		}
		else if ((POV == "") && (startYear == 0)) {
			openMissingInfoModal("POVStartMissing");
		}
		// propose to load with defaults
		else if (POV == "") {
					openContinueModal('POVMissing');
				}
				else if ((startYear == 0) && (endYear == 0)) {
					openContinueModal('bothMissing');
				}
				else if (startYear == 0) {
					openContinueModal('startMissing');
				}
				else if (endYear == 0) {
					openContinueModal('endMissing');
				}
				else {
					window.location.href = "demo.html?start="+startYear+"&end="+endYear+"&POV="+$scope.POV;
				}
}





