//init////////////////

// Check if Fabric.js is loaded
if (typeof fabric === 'undefined') {
    console.error('Fabric.js is not loaded! Please check the script tag in index.html');
    alert('Error: Fabric.js library is not loaded. Please refresh the page or check your internet connection.');
} else {
    console.log('Fabric.js loaded successfully');
}

// Initialize Firebase reference - optional, will work without Firebase
let intermediaChartRef = null;
let firebaseAvailable = false;

// Check if Firebase is available
if (window.firebaseDatabase && window.firebaseRef) {
    try {
        intermediaChartRef = window.firebaseRef(window.firebaseDatabase, 'intermediaChart');
        firebaseAvailable = true;
        console.log('Firebase is available and configured');
    } catch (error) {
        console.warn('Firebase configuration error:', error);
        firebaseAvailable = false;
    }
} else {
    console.log('Firebase not configured - running in local mode only');
    firebaseAvailable = false;
}

// get width and height of window
w = $("#canvas-div").width();
h = window.innerHeight;

//reload canvas on window resize
$( window ).resize(function() {
  location.reload();
});

// create a wrapper around native canvas element (with id="canvas")
var canvas = new fabric.Canvas('canvas');
canvas.setHeight(h);
canvas.setWidth(w);
canvas.setBackgroundColor('rgba(0, 0, 0, 00)', canvas.renderAll.bind(canvas)); //pink

// create the main intermedia circle
mainCircle = new fabric.Circle({
  radius:               w / 4, 
  fill:                 'transparent', 
  centeredScaling:      "true",
  stroke:               'black',
  strokeWidth:          7,
  left:                 w / 4, 
  top:                  100,
  selectable:           false,
});

// create the main intermedia title
var intermediaTitle = new fabric.Text('Intermedia', { 
  left: mainCircle.left + (mainCircle.radius * 2.5), // Position relative to circle
  top: mainCircle.top + (mainCircle.radius * 0.5), // Position relative to circle
  fontWeight: 'bold',
  angle: 118,
  selectable: false,
  fontSize: mainCircle.radius / 8
});

// Add curved path to the title (keeping original position)
var circleCenterX = mainCircle.left + mainCircle.radius;
var circleCenterY = mainCircle.top + mainCircle.radius;
var textRadius = mainCircle.radius + 20;

// Create a simple arc path for curved text
var curvedPath = new fabric.Path('M ' + (circleCenterX - textRadius) + ' ' + (circleCenterY - textRadius) + ' A ' + textRadius + ' ' + textRadius + ' 0 0 1 ' + (circleCenterX + textRadius) + ' ' + (circleCenterY - textRadius), {
  fill: 'transparent',
  stroke: 'transparent',
  visible: false
});

// Apply the curved path to the title (keeping original position)
intermediaTitle.set({
  path: curvedPath,
  pathSide: 'left',
  pathStartOffset: 0.2,
  pathEndOffset: 0.8
});


// add main circle and intermedia title to canvas
canvas.add(mainCircle);
canvas.add(intermediaTitle);

//TODO: populate with circles from firebase, if there are any


//ADD CIRCLE/////////////////////////////////////////////
// function for onClick event in dom button. index.html
function addCircle() {   

  labelText = $('#circleinput').val();

  
     circle = new fabric.Circle({

       originX:           'center',
       originY:           'center',
       radius:            mainCircle.radius / 6, 
       fill:              'transparent', 
       centeredScaling:   "true",
       stroke:            'black',
       strokeWidth:       1,
       lockRotation:      true,
       lockUniScaling:    true,
       hasRotatingPoint:  false,    
       
     });  

          // Calculate the maximum width for text to fit within the circle
     var circleDiameter = circle.radius * 2;
     var textWidth = circleDiameter * 0.8; // Leave 10% margin on each side
     
     // Use fixed font size instead of scaling with circle size
     var fontSize = 16; // Fixed font size that won't change when circle is resized

     label = new fabric.Textbox(labelText, {
       
       originX:           'center',
       originY:           'center',
       fontSize:           fontSize,
       hasRotatingPoint:   false,
       textAlign:          'center',
       width:              textWidth, // Set width to enable text wrapping
       editable:           false, // Make it read-only
       lockUniScaling:     true, // Prevent scaling
       lockRotation:       true, // Prevent rotation

     });

      // Create group with just the circle
      circleLabelGroup = new fabric.Group([ circle ], {
          
        //set position of group on canvas
        left: 100,
        top: 100,
        hasRotatingPoint:  false, 

      }); // end circleLabelGroup

  circleLabelGroup.label = label;
  label.circleGroup = circleLabelGroup;

  //add labeled circle group to the canvas
  canvas.add(circleLabelGroup);
  
  // Add the text separately so it doesn't scale with the circle
  canvas.add(label);
  
  // Function to update text position to center of circle
  function updateTextPosition() {
    // Calculate the actual center of the circle
    var circleCenterX = circleLabelGroup.left + (circle.radius * circleLabelGroup.scaleX);
    var circleCenterY = circleLabelGroup.top + (circle.radius * circleLabelGroup.scaleY);
    label.set({
      left: circleCenterX,
      top: circleCenterY
    });
  }
  
  // Initial positioning
  updateTextPosition();
  
  // Update text position when circle moves or scales
  circleLabelGroup.on('moving', updateTextPosition);
  circleLabelGroup.on('scaling', updateTextPosition);
  circleLabelGroup.on('modified', updateTextPosition);

  //get the local object as json
  var circleObj = circleLabelGroup.toObject();
  
  // Only try to save to Firebase if it's available
  if (firebaseAvailable && intermediaChartRef) {
    try {
      //push the object to firebase and get its firebase ID
      var newCircleRef = window.firebasePush(intermediaChartRef, circleObj);
      //set local name the same as remote name
      circleLabelGroup.name = newCircleRef.key;
      console.log('Circle saved to Firebase with ID:', newCircleRef.key);
    } catch (error) {
      console.warn('Failed to save to Firebase:', error);
      // Generate a local ID if Firebase fails
      circleLabelGroup.name = 'local_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }
  } else {
    // Generate a local ID when Firebase is not available
    circleLabelGroup.name = 'local_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    console.log('Circle created locally with ID:', circleLabelGroup.name);
  }

} //end addCircle


  $('#circleinput').on('keydown', function(event) {
    if (event.key === 'Enter' || event.which === 13) {
      event.preventDefault();
      addCircle();
    }
  });

  function syncInputFromSelection(event) {
    var selected = (event && event.selected && event.selected[0]) || event.target;
    if (!selected) {
      return;
    }
    if (selected.label && typeof selected.label.text === 'string') {
      $('#circleinput').val(selected.label.text);
    } else if (typeof selected.text === 'string') {
      $('#circleinput').val(selected.text);
    }
  }

  canvas.on('selection:created', syncInputFromSelection);
  canvas.on('selection:updated', syncInputFromSelection);
  canvas.on('selection:cleared', function() {
    $('#circleinput').val('');
  });

  canvas.on('object:modified', function(object) {
    
    // Only try to update Firebase if it's available
    if (firebaseAvailable && intermediaChartRef) {
      try {
        //get the remote circle with the same name as the one modified locally
        var firebaseCircleRef = window.firebaseChild(intermediaChartRef, object.target.name); 
        //get local object as json
        var clientCircle = object.target.toObject();
        //update remote values with local values
        window.firebaseUpdate(firebaseCircleRef, {

          scaleX: clientCircle.scaleX,
          scaleY: clientCircle.scaleY,
          top:    clientCircle.top,
          left:   clientCircle.left,

        });

        //access any child location's value
        var textLabelRef = window.firebaseChild(firebaseCircleRef, 'objects/1/text');    
        window.firebaseOnValue(textLabelRef, function(dataSnapshot) {
          var labelText = dataSnapshot.val();
          console.log(labelText);
        }, { onlyOnce: true });
      } catch (error) {
        console.warn('Failed to update Firebase:', error);
      }
    } else {
      console.log('Object modified locally (Firebase not available)');
    }
    
  });

// Download chart as PNG
function downloadChart() {
  // Store the original background color
  var originalBackground = canvas.backgroundColor;
  
  // Set white background for export
  canvas.setBackgroundColor('white', function() {
    // Get the canvas data URL as PNG
    var dataURL = canvas.toDataURL({
      format: 'png',
      quality: 1
    });
    
    // Create a temporary link element
    var link = document.createElement('a');
    link.download = 'intermedia-chart.png';
    link.href = dataURL;
    
    // Trigger the download
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Restore the original background color
    canvas.setBackgroundColor(originalBackground);
    
    console.log('Chart downloaded as PNG with white background');
  });
}