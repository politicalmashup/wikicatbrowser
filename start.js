$(document).ready(function(){

	var startYear=1960,
		endYear=2016;
//*** year pickers *+//
$('#startPicker').datepicker( 
{
	format: "yyyy",
	startView: 2,
	minViewMode: 2,
	autoclose: true,
	startDate: new Date(1960, 01, 01, 0, 0, 0, 0),
	endDate: new Date(2016, 01, 01, 0, 0, 0, 0)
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
		$('#endPicker').datepicker('setStartDate', (new Date(ev.date.getFullYear()+1, 01, 01, 0, 0, 0, 0)));
	});

$('#endPicker').datepicker( 
	
{
	format: "yyyy",
	startView: 2,
	minViewMode: 2,
	autoclose: true,
	startDate: new Date(1960, 01, 01, 0, 0, 0, 0),
	endDate: new Date(2016, 01, 01, 0, 0, 0, 0)

}).on("changeDate", function(ev){
		// get the entered year
		console.log(ev.date.getFullYear());
		endYear = ev.date.getFullYear();
		$('#startPicker').datepicker('setEndDate', (new Date(ev.date.getFullYear()-1, 01, 01, 0, 0, 0, 0)));
	});
	
//*** POV search box **//
// Submit search event.preventDefault() is important, this prevents the form from submitting
		$(document).on('click', 'form[role="search"] button[type="submit"]', function(event) {
			event.preventDefault();
			var $form = $(this).closest('form'),
				$input = $form.find('input');
			$form.addClass('active');
			console.log("Submit was trigered from inactive search" + $input.val());
			//$input.focus();
			// go to next page with demo and pass parameter as POV
			//TODO remove defaults for start+ end year, put warning if user did not enter these before
			window.location.href = "demo.html?start="+startYear+"&end="+endYear+"&POV="+$input.val();
		});

});