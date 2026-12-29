// ==========================================================
// RUFIJI DELTA MANGROVE DYNAMICS
// PHASE 01A — DATASET EXPLORATION
// Version: 01
// Study Period: 1984–2023
// ==========================================================


// ==========================================================
// 01. USER SETTINGS
// ==========================================================

var START_YEAR = 1984;
var END_YEAR = 2023;

var TARGET_CRS = 'EPSG:32737';
var SCALE = 30;


// ==========================================================
// 02. PROVISIONAL STUDY AREA
// ==========================================================

// For dataset exploration only.
// Replace with verified Rufiji Delta boundary before analysis.

var aoi = ee.Geometry.Rectangle(
  [39.05, -8.40, 39.80, -7.50],
  null,
  false
);

Map.setOptions('SATELLITE');
Map.centerObject(aoi, 9);

var boundary = ee.FeatureCollection([
  ee.Feature(aoi)
]);

Map.addLayer(
  boundary.style({
    color: 'FFFF00',
    fillColor: '00000000',
    width: 2
  }),
  {},
  '01 | Provisional Study Area'
);


// ==========================================================
// 03. LOAD MANGROVE DATASET
// ==========================================================

var mangrove = ee.ImageCollection(
  'projects/mangrovedatahub2/assets/CGMD-AFCC30'
)
.filterBounds(aoi)
.filter(ee.Filter.gte('year', START_YEAR))
.filter(ee.Filter.lte('year', END_YEAR));


// ==========================================================
// 04. DATASET INVENTORY
// ==========================================================

print('01A.1 | Image Collection', mangrove);

print(
  '01A.2 | Total image count',
  mangrove.size()
);

print(
  '01A.3 | Available tile IDs',
  mangrove.aggregate_array('tile_id').distinct()
);

print(
  '01A.4 | Available years',
  mangrove.aggregate_array('year').distinct().sort()
);

print(
  '01A.5 | Number of unique years',
  mangrove.aggregate_array('year').distinct().size()
);

print(
  '01A.6 | Images per year',
  mangrove.aggregate_histogram('year')
);

print(
  '01A.7 | First image metadata',
  mangrove.first()
);

print(
  '01A.8 | Band names',
  ee.Image(mangrove.first()).bandNames()
);

print(
  '01A.9 | Native projection',
  ee.Image(mangrove.first())
    .select('FCC')
    .projection()
);

print(
  '01A.10 | Native spatial resolution',
  ee.Image(mangrove.first())
    .select('FCC')
    .projection()
    .nominalScale()
);


// ==========================================================
// 05. TEMPORAL COMPLETENESS
// ==========================================================

var expectedYears = ee.List.sequence(
  START_YEAR,
  END_YEAR
);

var availableYears = mangrove
  .aggregate_array('year')
  .distinct()
  .sort();

var missingYears = expectedYears.removeAll(
  availableYears
);

print(
  '01A.11 | Expected years',
  expectedYears.size()
);

print(
  '01A.12 | Missing years',
  missingYears
);

print(
  '01A.13 | Temporal inventory status',
  ee.Algorithms.If(
    missingYears.size().eq(0),
    'PASS',
    'INCOMPLETE'
  )
);


// ==========================================================
// 06. ANNUAL IMAGE FUNCTION
// ==========================================================

function annualFCC(year) {

  var annual = mangrove
    .filter(ee.Filter.eq('year', year))
    .select('FCC');

  var empty = ee.Image.constant(0)
    .rename('FCC')
    .selfMask();

  return ee.Image(
    ee.Algorithms.If(
      annual.size().gt(0),
      annual.mosaic(),
      empty
    )
  )
  .clip(aoi)
  .set('year', year)
  .set(
    'system:time_start',
    ee.Date.fromYMD(year, 1, 1).millis()
  );

}


// ==========================================================
// 07. VISUALIZATION PARAMETERS
// ==========================================================

var fccVis = {
  min: 0,
  max: 100,
  palette: [
    'FFFFE5',
    'F7FCB9',
    'D9F0A3',
    'ADDD8E',
    '78C679',
    '41AB5D',
    '238443',
    '006837',
    '004529'
  ]
};


// ==========================================================
// 08. MULTI-YEAR PREVIEW
// ==========================================================

var previewYears = [
  1984,
  1990,
  2000,
  2010,
  2020,
  2023
];

previewYears.forEach(function(year) {

  var image = annualFCC(year);

  Map.addLayer(
    image.updateMask(image.gt(0)),
    fccVis,
    'FCC | ' + year,
    year === 2023
  );

});


// ==========================================================
// 09. ANNUAL IMAGE INVENTORY TABLE
// ==========================================================

var inventory = ee.FeatureCollection(
  expectedYears.map(function(year) {

    year = ee.Number(year);

    var collection = mangrove.filter(
      ee.Filter.eq('year', year)
    );

    return ee.Feature(null, {
      year: year,
      image_count: collection.size(),
      tile_ids: collection
        .aggregate_array('tile_id')
        .distinct()
        .join(', '),
      availability: ee.Algorithms.If(
        collection.size().gt(0),
        'AVAILABLE',
        'MISSING'
      )
    });

  })
);

print(
  '01A.14 | Annual inventory table',
  inventory
);


// ==========================================================
// 10. DATA AVAILABILITY CHART
// ==========================================================

var chart = ui.Chart.feature.byFeature(
  inventory,
  'year',
  ['image_count']
)
.setChartType('ColumnChart')
.setOptions({
  title: 'Rufiji Delta | Annual Image Availability',
  hAxis: {
    title: 'Year',
    format: '####'
  },
  vAxis: {
    title: 'Number of Images',
    minValue: 0
  },
  colors: ['#00796B'],
  legend: {
    position: 'none'
  }
});

print(chart);


// ==========================================================
// END OF PHASE 01A
// ==========================================================

// ==========================================================
// RUFIJI DELTA MANGROVE DYNAMICS
// PHASE 01B — SPATIAL AND TEMPORAL DATA QUALITY
// Period: 1984–2023
// Resolution: 30 m
// Version: 01
// ==========================================================


// ==========================================================
// 01. USER SETTINGS
// ==========================================================

var START_YEAR = 1984;
var END_YEAR = 2023;
var EXPECTED_YEARS = 40;

var TARGET_CRS = 'EPSG:32737';
var SCALE = 30;

var TILE_ID = 'EasternAfrica';


// ==========================================================
// 02. PROVISIONAL STUDY AREA
// ==========================================================

var aoi = ee.Geometry.Rectangle(
  [39.05, -8.40, 39.80, -7.50],
  null,
  false
);

Map.setOptions('SATELLITE');
Map.centerObject(aoi, 9);

var boundary = ee.FeatureCollection([
  ee.Feature(aoi)
]);

Map.addLayer(
  boundary.style({
    color: 'FFFF00',
    fillColor: '00000000',
    width: 2
  }),
  {},
  '01 | Study Area'
);


// ==========================================================
// 03. CORRECTED IMAGE COLLECTION
// ==========================================================

var mangrove = ee.ImageCollection(
  'projects/mangrovedatahub2/assets/CGMD-AFCC30'
)
.filterBounds(aoi)
.filter(ee.Filter.eq('tile_id', TILE_ID))
.filter(ee.Filter.gte('year', START_YEAR))
.filter(ee.Filter.lte('year', END_YEAR))
.select('FCC')
.sort('year');

print(
  '01B.1 | Corrected image count',
  mangrove.size()
);

print(
  '01B.2 | Regional tile',
  mangrove.aggregate_array('tile_id').distinct()
);

print(
  '01B.3 | Images per year',
  mangrove.aggregate_histogram('year')
);

var years = ee.List.sequence(
  START_YEAR,
  END_YEAR
);

var availableYears = mangrove
  .aggregate_array('year')
  .distinct()
  .sort();

var missingYears = years.removeAll(
  availableYears
);

print(
  '01B.4 | Missing years',
  missingYears
);

var temporalPass = mangrove.size()
  .eq(EXPECTED_YEARS)
  .and(availableYears.size().eq(EXPECTED_YEARS));

print(
  '01B.5 | Temporal integrity',
  ee.Algorithms.If(
    temporalPass,
    'PASS',
    'FAIL'
  )
);


// ==========================================================
// 04. FCC RANGE VALIDATION
// ==========================================================

// Keep valid zero values.
// Exclude values outside the documented range.

var validCollection = mangrove.map(function(image) {

  var valid = image.gte(0)
    .and(image.lte(100));

  return image
    .updateMask(valid)
    .copyProperties(image, [
      'year',
      'tile_id',
      'system:time_start'
    ]);

});

var invalidCollection = mangrove.map(function(image) {

  return image.lt(0)
    .or(image.gt(100))
    .rename('invalid');

});

var invalidCount = invalidCollection
  .sum()
  .clip(aoi)
  .rename('invalid_observations');

var invalidStats = invalidCount.reduceRegion({
  reducer: ee.Reducer.sum(),
  geometry: aoi,
  crs: TARGET_CRS,
  scale: SCALE,
  maxPixels: 1e10,
  tileScale: 8
});

print(
  '01B.6 | Out-of-range observations',
  invalidStats
);


// ==========================================================
// 05. TEMPORAL OBSERVATION COUNT
// ==========================================================

var observationCount = validCollection
  .count()
  .rename('valid_years')
  .clip(aoi);

var observationVis = {
  min: 1,
  max: 40,
  palette: [
    '8B0000',
    'D73027',
    'FC8D59',
    'FEE08B',
    'FFFFBF',
    'D9EF8B',
    '91CF60',
    '1A9850',
    '006837'
  ]
};

Map.addLayer(
  observationCount,
  observationVis,
  '02 | Valid FCC Years (1–40)',
  true
);


// ==========================================================
// 06. TEMPORAL COVERAGE PERCENTAGE
// ==========================================================

var coverage = observationCount
  .divide(EXPECTED_YEARS)
  .multiply(100)
  .rename('coverage_pct');

Map.addLayer(
  coverage,
  {
    min: 0,
    max: 100,
    palette: [
      'A50026',
      'F46D43',
      'FEE08B',
      'FFFFBF',
      'A6D96A',
      '006837'
    ]
  },
  '03 | Temporal Coverage (%)',
  false
);


// ==========================================================
// 07. OBSERVATION SUMMARY STATISTICS
// ==========================================================

var summaryReducer = ee.Reducer.minMax()
  .combine({
    reducer2: ee.Reducer.mean(),
    sharedInputs: true
  })
  .combine({
    reducer2: ee.Reducer.percentile(
      [5, 25, 50, 75, 95]
    ),
    sharedInputs: true
  });

var observationStats = observationCount
  .reduceRegion({
    reducer: summaryReducer,
    geometry: aoi,
    crs: TARGET_CRS,
    scale: SCALE,
    maxPixels: 1e10,
    tileScale: 8
  });

print(
  '01B.7 | Valid observation statistics',
  observationStats
);

var coverageStats = coverage.reduceRegion({
  reducer: summaryReducer,
  geometry: aoi,
  crs: TARGET_CRS,
  scale: SCALE,
  maxPixels: 1e10,
  tileScale: 8
});

print(
  '01B.8 | Temporal coverage statistics',
  coverageStats
);


// ==========================================================
// 08. OBSERVATION FREQUENCY DISTRIBUTION
// ==========================================================

var frequency = observationCount.reduceRegion({
  reducer: ee.Reducer.frequencyHistogram().unweighted(),
  geometry: aoi,
  crs: TARGET_CRS,
  scale: SCALE,
  maxPixels: 1e10,
  tileScale: 8
});

print(
  '01B.9 | Observation frequency',
  frequency
);

var histogram = ee.Dictionary(
  frequency.get('valid_years')
);

var frequencyTable = ee.FeatureCollection(
  ee.List.sequence(1, 40).map(function(n) {

    n = ee.Number(n);

    var pixels = ee.Number(
      histogram.get(n.format('%d'), 0)
    );

    return ee.Feature(null, {
      valid_years: n,
      pixel_count: pixels
    });

  })
);

var frequencyChart = ui.Chart.feature.byFeature(
  frequencyTable,
  'valid_years',
  ['pixel_count']
)
.setChartType('ColumnChart')
.setOptions({
  title: 'Rufiji Delta | FCC Observation Frequency',
  hAxis: {
    title: 'Number of Years with Valid FCC'
  },
  vAxis: {
    title: 'Number of Pixels',
    minValue: 0
  },
  colors: ['#00695C'],
  legend: {
    position: 'none'
  }
});

print(
  '01B.10 | Observation distribution',
  frequencyChart
);


// ==========================================================
// 09. TEMPORAL COVERAGE CLASSES
// ==========================================================

// Diagnostic classes only.
// These are not final trend eligibility thresholds.

var coverageClass = observationCount
  .multiply(0)
  .add(1)
  .where(observationCount.gte(10), 2)
  .where(observationCount.gte(20), 3)
  .where(observationCount.gte(30), 4)
  .where(observationCount.eq(40), 5)
  .rename('coverage_class');

Map.addLayer(
  coverageClass,
  {
    min: 1,
    max: 5,
    palette: [
      'D73027',
      'FC8D59',
      'FEE08B',
      '91CF60',
      '006837'
    ]
  },
  '04 | Temporal Coverage Classes',
  false
);


// ==========================================================
// 10. COMPLETE TIME SERIES
// ==========================================================

var completeSeries = observationCount
  .eq(EXPECTED_YEARS)
  .selfMask();

Map.addLayer(
  completeSeries,
  {
    palette: ['00FF88']
  },
  '05 | Complete FCC Series (40 Years)',
  false
);


// ==========================================================
// 11. INCOMPLETE TIME SERIES
// ==========================================================

var incompleteSeries = observationCount
  .lt(EXPECTED_YEARS)
  .selfMask();

Map.addLayer(
  incompleteSeries,
  {
    palette: ['FF5733']
  },
  '06 | Incomplete FCC Series',
  false
);


// ==========================================================
// 12. AREA BY TEMPORAL COVERAGE CLASS
// ==========================================================

var areaImage = ee.Image.pixelArea()
  .divide(10000)
  .rename('area_ha')
  .addBands(coverageClass);

var classArea = areaImage.reduceRegion({
  reducer: ee.Reducer.sum().group({
    groupField: 1,
    groupName: 'coverage_class'
  }),
  geometry: aoi,
  crs: TARGET_CRS,
  scale: SCALE,
  maxPixels: 1e10,
  tileScale: 8
});

print(
  '01B.11 | Coverage class area (ha)',
  classArea
);


// ==========================================================
// 13. ANNUAL VALID PIXEL STATISTICS
// ==========================================================

var annualStats = ee.FeatureCollection(
  availableYears.map(function(year) {

    year = ee.Number(year);

    var image = ee.Image(
      validCollection
        .filter(ee.Filter.eq('year', year))
        .first()
    );

    var stats = image.reduceRegion({
      reducer: ee.Reducer.count()
        .combine({
          reducer2: ee.Reducer.minMax(),
          sharedInputs: true
        }),
      geometry: aoi,
      crs: TARGET_CRS,
      scale: SCALE,
      maxPixels: 1e10,
      tileScale: 8
    });

    return ee.Feature(null, {
      year: year,
      valid_pixels: stats.get('FCC_count'),
      fcc_min: stats.get('FCC_min'),
      fcc_max: stats.get('FCC_max')
    });

  })
).sort('year');

print(
  '01B.12 | Annual valid pixel statistics',
  annualStats
);

var annualChart = ui.Chart.feature.byFeature(
  annualStats,
  'year',
  ['valid_pixels']
)
.setChartType('LineChart')
.setOptions({
  title: 'Rufiji Delta | Annual Valid FCC Pixels',
  hAxis: {
    title: 'Year',
    format: '####'
  },
  vAxis: {
    title: 'Valid Pixel Count'
  },
  colors: ['#00796B'],
  lineWidth: 2,
  pointSize: 3,
  legend: {
    position: 'none'
  }
});

print(
  '01B.13 | Annual valid pixel chart',
  annualChart
);


// ==========================================================
// 14. REFERENCE YEAR PREVIEW
// ==========================================================

var fccVis = {
  min: 0,
  max: 100,
  palette: [
    'FFFFE5',
    'D9F0A3',
    '78C679',
    '238443',
    '004529'
  ]
};

[1984, 2000, 2010, 2023].forEach(function(year) {

  var image = ee.Image(
    validCollection
      .filter(ee.Filter.eq('year', year))
      .first()
  );

  Map.addLayer(
    image.clip(aoi),
    fccVis,
    'FCC | ' + year,
    false
  );

});


// ==========================================================
// 15. OPTIONAL BATCH EXPORT FOR ANNUAL QA
// ==========================================================

Export.table.toDrive({
  collection: annualStats,
  description: 'Rufiji_01B_Annual_FCC_QA',
  folder: 'RUFIJI_MANGROVE_DYNAMICS',
  fileFormat: 'CSV',
  selectors: [
    'year',
    'valid_pixels',
    'fcc_min',
    'fcc_max'
  ]
});


// ==========================================================
// END OF PHASE 01B
// ==========================================================

// ==========================================================
// RUFIJI DELTA MANGROVE DYNAMICS
// PHASE 01B.12–01B.13
// ANNUAL FCC DATA QUALITY ASSESSMENT
// RESOURCE OPTIMIZED EDITION — V02
// ==========================================================


// ==========================================================
// 01. SETTINGS
// ==========================================================

var START_YEAR = 1984;
var END_YEAR = 2023;

var TARGET_CRS = 'EPSG:32737';
var SCALE = 30;

var aoi = ee.Geometry.Rectangle(
  [39.05, -8.40, 39.80, -7.50],
  null,
  false
);


// ==========================================================
// 02. LOAD CORRECTED COLLECTION
// ==========================================================

var mangrove = ee.ImageCollection(
  'projects/mangrovedatahub2/assets/CGMD-AFCC30'
)
.filterBounds(aoi)
.filter(ee.Filter.eq('tile_id', 'EasternAfrica'))
.filter(ee.Filter.gte('year', START_YEAR))
.filter(ee.Filter.lte('year', END_YEAR))
.select('FCC')
.sort('year');

print(
  '01B.12A | Image count',
  mangrove.size()
);


// ==========================================================
// 03. VALID FCC VALUES
// ==========================================================

var validCollection = mangrove.map(function(image) {

  var valid = image.gte(0)
    .and(image.lte(100));

  return image
    .updateMask(valid)
    .copyProperties(image, [
      'year',
      'system:time_start'
    ]);

}).sort('year');


// ==========================================================
// 04. CREATE ANNUAL BAND STACK
// ==========================================================

var years = ee.List.sequence(
  START_YEAR,
  END_YEAR
);

var bandNames = years.map(function(year) {

  return ee.String('FCC_')
    .cat(ee.Number(year).format('%d'));

});

var stack = validCollection
  .toBands()
  .rename(bandNames);

print(
  '01B.12B | Annual band count',
  stack.bandNames().size()
);

print(
  '01B.12C | Annual band names',
  stack.bandNames()
);


// ==========================================================
// 05. SINGLE REGIONAL REDUCTION
// ==========================================================

var reducer = ee.Reducer.count()
  .combine({
    reducer2: ee.Reducer.minMax().unweighted(),
    sharedInputs: true
  });

var annualDictionary = stack.reduceRegion({
  reducer: reducer,
  geometry: aoi,
  crs: TARGET_CRS,
  scale: SCALE,
  maxPixels: 1e10,
  tileScale: 4
});


// ==========================================================
// 06. CONVERT DICTIONARY TO TABLE
// ==========================================================

var annualTable = ee.FeatureCollection(
  years.map(function(year) {

    year = ee.Number(year);

    var prefix = ee.String('FCC_')
      .cat(year.format('%d'));

    var count = ee.Number(
      annualDictionary.get(
        prefix.cat('_count'), 0
      )
    );

    var minimum = annualDictionary.get(
      prefix.cat('_min')
    );

    var maximum = annualDictionary.get(
      prefix.cat('_max')
    );

    return ee.Feature(null, {

      year: year,
      valid_pixels: count,
      fcc_min: minimum,
      fcc_max: maximum,

      availability: ee.Algorithms.If(
        count.gt(0),
        'AVAILABLE',
        'NO_VALID_PIXELS'
      )

    });

  })
).sort('year');


// ==========================================================
// 07. DISPLAY RESULTS FROM ONE SERVER REQUEST
// ==========================================================

annualTable.evaluate(function(result, error) {

  if (error) {

    print('Annual QA error', error);
    print('Use the CSV export in Tasks.');
    return;

  }

  var rows = result.features.map(function(feature) {
    return feature.properties;
  });

  var localTable = ee.FeatureCollection(
    rows.map(function(row) {
      return ee.Feature(null, row);
    })
  );

  print(
    '01B.12D | Annual FCC statistics',
    localTable
  );

  var counts = rows.map(function(row) {
    return row.valid_pixels;
  });

  var minCount = Math.min.apply(null, counts);
  var maxCount = Math.max.apply(null, counts);

  var total = counts.reduce(function(sum, value) {
    return sum + value;
  }, 0);

  print(
    '01B.12E | Minimum annual valid pixels',
    minCount
  );

  print(
    '01B.12F | Maximum annual valid pixels',
    maxCount
  );

  print(
    '01B.12G | Mean annual valid pixels',
    total / rows.length
  );

  print(
    '01B.12H | Year(s) with minimum coverage',
    rows.filter(function(row) {
      return row.valid_pixels === minCount;
    })
  );

  print(
    '01B.12I | Year(s) with maximum coverage',
    rows.filter(function(row) {
      return row.valid_pixels === maxCount;
    })
  );

  print(
    '01B.12J | Total pixel-year observations',
    total
  );

  print(
    '01B.12K | Histogram consistency',
    total === 20169548 ? 'PASS' : 'REVIEW'
  );

  // ========================================================
  // 08. ANNUAL VALID PIXEL CHART
  // ========================================================

  var chart = ui.Chart.feature.byFeature(
    localTable,
    'year',
    ['valid_pixels']
  )
  .setChartType('LineChart')
  .setOptions({

    title:
      'Rufiji Delta | Annual Valid FCC Pixels (1984–2023)',

    hAxis: {
      title: 'Year',
      format: '####',
      gridlines: {
        count: 10
      }
    },

    vAxis: {
      title: 'Number of Valid FCC Pixels'
    },

    colors: ['#00695C'],

    lineWidth: 2.5,

    pointSize: 4,

    legend: {
      position: 'none'
    },

    backgroundColor: '#FFFFFF',

    chartArea: {
      left: 90,
      right: 30,
      top: 60,
      bottom: 70
    }

  });

  print(
    '01B.13 | Annual valid pixel chart',
    chart
  );

});


// ==========================================================
// 09. BATCH EXPORT
// ==========================================================

Export.table.toDrive({

  collection: annualTable,

  description: 'Rufiji_01B_Annual_FCC_QA_V02',

  folder: 'RUFIJI_MANGROVE_DYNAMICS',

  fileNamePrefix: 'Rufiji_01B_Annual_FCC_QA_1984_2023',

  fileFormat: 'CSV',

  selectors: [
    'year',
    'valid_pixels',
    'fcc_min',
    'fcc_max',
    'availability'
  ]

});


// ==========================================================
// END OF PHASE 01B — OPTIMIZED EDITION
// ==========================================================

// ==========================================================
// RUFIJI DELTA MANGROVE DYNAMICS
// PHASE 01C.1 — BOUNDARY EXPLORATION
// AND 1994 SPATIAL ANOMALY VERIFICATION
// ==========================================================


// ==========================================================
// 01. SETTINGS
// ==========================================================

var START_YEAR = 1984;
var END_YEAR = 2023;

var TARGET_CRS = 'EPSG:32737';
var SCALE = 30;

var searchArea = ee.Geometry.Rectangle(
  [39.05, -8.40, 39.80, -7.50],
  null,
  false
);

Map.setOptions('SATELLITE');
Map.centerObject(searchArea, 9);


// ==========================================================
// 02. LOAD GLOBAL DELTA POLYGONS
// ==========================================================

var deltas = ee.FeatureCollection(
  'projects/sat-io/open-datasets/delta/delta-convex-hull'
);

var candidates = deltas.filterBounds(searchArea);

print(
  '01C.1 | Candidate delta count',
  candidates.size()
);

print(
  '01C.2 | Candidate delta features',
  candidates
);

print(
  '01C.3 | Candidate attribute sample',
  candidates.limit(1)
);


// ==========================================================
// 03. CANDIDATE BOUNDARY AREA
// ==========================================================

var candidateStats = candidates.map(function(feature) {

  var area = feature.geometry().area(10);

  return feature.set({

    area_ha: area.divide(10000),

    area_km2: area.divide(1000000)

  });

});

print(
  '01C.4 | Candidate boundary statistics',
  candidateStats
);


// ==========================================================
// 04. LOAD FCC COLLECTION
// ==========================================================

var mangrove = ee.ImageCollection(
  'projects/mangrovedatahub2/assets/CGMD-AFCC30'
)
.filterBounds(searchArea)
.filter(ee.Filter.eq('tile_id', 'EasternAfrica'))
.filter(ee.Filter.gte('year', START_YEAR))
.filter(ee.Filter.lte('year', END_YEAR))
.select('FCC')
.sort('year');

var validCollection = mangrove.map(function(image) {

  var valid = image.gte(0)
    .and(image.lte(100));

  return image.updateMask(valid)
    .copyProperties(image, [
      'year',
      'system:time_start'
    ]);

});


// ==========================================================
// 05. ANNUAL FCC FUNCTION
// ==========================================================

function getFCC(year) {

  return ee.Image(
    validCollection
      .filter(ee.Filter.eq('year', year))
      .first()
  ).clip(searchArea);

}

var fcc1993 = getFCC(1993);
var fcc1994 = getFCC(1994);
var fcc1995 = getFCC(1995);
var fcc2023 = getFCC(2023);


// ==========================================================
// 06. FCC VISUALIZATION
// ==========================================================

var fccVis = {
  min: 0,
  max: 100,
  palette: [
    'FFFFE5',
    'D9F0A3',
    '78C679',
    '238443',
    '004529'
  ]
};

Map.addLayer(
  fcc1993,
  fccVis,
  '01 | FCC 1993',
  false
);

Map.addLayer(
  fcc1994,
  fccVis,
  '02 | FCC 1994',
  false
);

Map.addLayer(
  fcc1995,
  fccVis,
  '03 | FCC 1995',
  false
);

Map.addLayer(
  fcc2023,
  fccVis,
  '04 | FCC 2023',
  false
);


// ==========================================================
// 07. MULTI-YEAR FCC FOOTPRINT
// ==========================================================

var observationCount = validCollection
  .count()
  .rename('valid_years')
  .clip(searchArea);

var historicalFootprint = observationCount
  .gte(1)
  .selfMask();

Map.addLayer(
  historicalFootprint,
  {
    palette: ['00FF88']
  },
  '05 | Historical FCC Footprint',
  true
);


// ==========================================================
// 08. VALIDITY MASKS
// ==========================================================

// Zero is applied ONLY to binary validity masks.
// Original FCC values remain unchanged.

function validityMask(image) {

  return image.mask()
    .unmask(0, false)
    .gt(0)
    .clip(searchArea)
    .rename('valid');

}

var valid1993 = validityMask(fcc1993);
var valid1994 = validityMask(fcc1994);
var valid1995 = validityMask(fcc1995);


// ==========================================================
// 09. DETECT 1994 COVERAGE GAP
// ==========================================================

// Valid in 1993 and 1995 but missing in 1994.

var gap1994 = valid1993
  .and(valid1994.not())
  .and(valid1995)
  .rename('gap_1994');

Map.addLayer(
  gap1994.selfMask(),
  {
    palette: ['FF0000']
  },
  '06 | 1994 Coverage Gap',
  false
);


// ==========================================================
// 10. EXACT 39-YEAR PIXEL DIAGNOSTIC
// ==========================================================

var pixels39 = observationCount.eq(39);

var missingOnly1994 = pixels39
  .and(valid1994.not())
  .rename('missing_only_1994');

var missingOtherYear = pixels39
  .and(valid1994)
  .rename('missing_other_year');

Map.addLayer(
  missingOnly1994.selfMask(),
  {
    palette: ['FF00FF']
  },
  '07 | Missing Only 1994',
  false
);

Map.addLayer(
  missingOtherYear.selfMask(),
  {
    palette: ['FFA500']
  },
  '08 | Missing Other Years',
  false
);


// ==========================================================
// 11. SINGLE REDUCTION FOR ANOMALY STATISTICS
// ==========================================================

var diagnosticStack = ee.Image.cat([

  pixels39.rename('total_39_year_pixels'),

  missingOnly1994,

  missingOtherYear,

  gap1994

]);

var diagnosticStats = diagnosticStack.reduceRegion({

  reducer: ee.Reducer.sum().unweighted(),

  geometry: searchArea,

  crs: TARGET_CRS,

  scale: SCALE,

  maxPixels: 1e10,

  tileScale: 4

});

print(
  '01C.5 | 1994 anomaly statistics',
  diagnosticStats
);

var total39 = ee.Number(
  diagnosticStats.get('total_39_year_pixels')
);

var missing1994Count = ee.Number(
  diagnosticStats.get('missing_only_1994')
);

var missingPercentage = missing1994Count
  .divide(total39.max(1))
  .multiply(100);

print(
  '01C.6 | Percentage missing only 1994',
  missingPercentage
);

print(
  '01C.7 | Previous histogram consistency',
  ee.Algorithms.If(
    total39.eq(207365),
    'PASS',
    'REVIEW'
  )
);


// ==========================================================
// 12. DISPLAY DELTA BOUNDARIES
// ==========================================================

Map.addLayer(
  candidates.style({
    color: 'FFFF00',
    fillColor: '00000000',
    width: 3
  }),
  {},
  '09 | Candidate Delta Boundary',
  true
);

var searchBoundary = ee.FeatureCollection([
  ee.Feature(searchArea)
]);

Map.addLayer(
  searchBoundary.style({
    color: 'FFFFFF',
    fillColor: '00000000',
    width: 2
  }),
  {},
  '10 | Provisional Search Area',
  true
);

// ==========================================================
// PHASE 01C.2
// RUFIJI DELTA BOUNDARY RECONSTRUCTION
// AND SPATIAL COMPARISON
// ==========================================================


// ==========================================================
// 01. EXTRACT ORIGINAL DELTA FEATURE
// ==========================================================

var rufijiFeature = ee.Feature(
  candidates.filter(
    ee.Filter.eq('ID', '0309')
  ).first()
);

var originalBoundary = rufijiFeature.geometry();

print(
  '01C.2A | Original Rufiji feature',
  rufijiFeature
);


// ==========================================================
// 02. EXTRACT FIVE REFERENCE POINTS
// ==========================================================

function createReferencePoint(prefix) {

  var longitude = ee.Number(
    rufijiFeature.get(prefix + '_Lon')
  );

  var latitude = ee.Number(
    rufijiFeature.get(prefix + '_Lat')
  );

  return ee.Feature(
    ee.Geometry.Point([longitude, latitude]),
    {
      point_id: prefix,
      longitude: longitude,
      latitude: latitude
    }
  );

}

var DN = createReferencePoint('DN');
var RM = createReferencePoint('RM');
var S1 = createReferencePoint('S1');
var S2 = createReferencePoint('S2');
var OB = createReferencePoint('OB');

var referencePoints = ee.FeatureCollection([
  DN, RM, S1, S2, OB
]);

print(
  '01C.2B | Five reference points',
  referencePoints
);


// ==========================================================
// 03. RECONSTRUCT FIVE-POINT CONVEX HULL
// FIXED GEOMETRY VERSION
// ==========================================================

var reconstructedBoundary = referencePoints
  .geometry(10)
  .convexHull(10);

print(
  '01C.2C | Reconstructed geometry',
  reconstructedBoundary
);

print(
  '01C.2C.1 | Original projection',
  originalBoundary.projection()
);

print(
  '01C.2C.2 | Reconstructed projection',
  reconstructedBoundary.projection()
);

print(
  '01C.2C.3 | Reconstructed coordinates',
  reconstructedBoundary.coordinates()
);


// ==========================================================
// 04. BOUNDARY AREA COMPARISON
// FIXED GEOMETRY VERSION
// ==========================================================

var originalArea = originalBoundary.area({
  maxError: 10
});

var reconstructedArea = reconstructedBoundary.area({
  maxError: 10
});

var additionalGeometry = reconstructedBoundary
  .difference({
    right: originalBoundary,
    maxError: 10
  });

var additionalArea = additionalGeometry.area({
  maxError: 10
});

var areaComparison = ee.Dictionary({

  original_area_km2:
    originalArea.divide(1000000),

  reconstructed_area_km2:
    reconstructedArea.divide(1000000),

  original_area_ha:
    originalArea.divide(10000),

  reconstructed_area_ha:
    reconstructedArea.divide(10000),

  additional_area_ha:
    additionalArea.divide(10000),

  area_change_pct:
    reconstructedArea
      .subtract(originalArea)
      .divide(originalArea)
      .multiply(100)

});

print(
  '01C.2D | Boundary area comparison',
  areaComparison
);


// ==========================================================
// 04. BOUNDARY AREA COMPARISON
// ==========================================================

var originalArea = originalBoundary.area(10);

var reconstructedArea =
  reconstructedBoundary.area(10);

var additionalArea = reconstructedBoundary
  .difference(originalBoundary, 10)
  .area(10);

var areaComparison = ee.Dictionary({

  original_area_km2:
    originalArea.divide(1e6),

  reconstructed_area_km2:
    reconstructedArea.divide(1e6),

  original_area_ha:
    originalArea.divide(10000),

  reconstructed_area_ha:
    reconstructedArea.divide(10000),

  additional_area_ha:
    additionalArea.divide(10000),

  area_change_pct:
    reconstructedArea
      .subtract(originalArea)
      .divide(originalArea)
      .multiply(100)

});

print(
  '01C.2D | Boundary area comparison',
  areaComparison
);


// ==========================================================
// 05. CREATE BOUNDARY MASKS
// ==========================================================

var originalMask = ee.Image.constant(1)
  .clip(originalBoundary)
  .unmask(0, false)
  .clip(searchArea)
  .rename('original');

var reconstructedMask = ee.Image.constant(1)
  .clip(reconstructedBoundary)
  .unmask(0, false)
  .clip(searchArea)
  .rename('reconstructed');

var footprint = observationCount
  .gte(1)
  .unmask(0, false)
  .clip(searchArea)
  .rename('footprint');


// ==========================================================
// 06. HISTORICAL FCC SPATIAL OVERLAP
// ==========================================================

var insideOriginal = footprint
  .and(originalMask)
  .rename('inside_original');

var insideReconstructed = footprint
  .and(reconstructedMask)
  .rename('inside_reconstructed');

var newlyIncluded = footprint
  .and(reconstructedMask)
  .and(originalMask.not())
  .rename('newly_included');

var outsideReconstructed = footprint
  .and(reconstructedMask.not())
  .rename('outside_reconstructed');


// ==========================================================
// 07. AREA CALCULATION
// ==========================================================

var pixelAreaHa = ee.Image.pixelArea()
  .divide(10000);

var overlapStack = ee.Image.cat([

  footprint.rename('search_footprint_ha'),

  insideOriginal.rename('original_fcc_ha'),

  insideReconstructed.rename(
    'reconstructed_fcc_ha'
  ),

  newlyIncluded.rename('additional_fcc_ha'),

  outsideReconstructed.rename(
    'outside_reconstructed_ha'
  )

]).multiply(pixelAreaHa);

var overlapStats = overlapStack.reduceRegion({

  reducer: ee.Reducer.sum(),

  geometry: searchArea,

  crs: TARGET_CRS,

  scale: SCALE,

  maxPixels: 1e10,

  tileScale: 4

});

print(
  '01C.2E | Historical FCC overlap (ha)',
  overlapStats
);


// ==========================================================
// 08. PERCENTAGE COMPARISON
// ==========================================================

var totalFootprint = ee.Number(
  overlapStats.get('search_footprint_ha')
);

var originalFCC = ee.Number(
  overlapStats.get('original_fcc_ha')
);

var reconstructedFCC = ee.Number(
  overlapStats.get('reconstructed_fcc_ha')
);

var comparison = ee.Dictionary({

  original_capture_pct:
    originalFCC
      .divide(totalFootprint.max(1))
      .multiply(100),

  reconstructed_capture_pct:
    reconstructedFCC
      .divide(totalFootprint.max(1))
      .multiply(100),

  additional_FCC_pct_of_search:
    reconstructedFCC
      .subtract(originalFCC)
      .divide(totalFootprint.max(1))
      .multiply(100)

});

print(
  '01C.2F | FCC footprint capture comparison',
  comparison
);


// ==========================================================
// 09. DISPLAY ORIGINAL BOUNDARY
// ==========================================================

var originalFC = ee.FeatureCollection([
  ee.Feature(originalBoundary)
]);

Map.addLayer(
  originalFC.style({
    color: 'FFFF00',
    fillColor: '00000000',
    width: 3
  }),
  {},
  '11 | Original Boundary',
  true
);


// ==========================================================
// 10. DISPLAY RECONSTRUCTED BOUNDARY
// ==========================================================

var reconstructedFC = ee.FeatureCollection([
  ee.Feature(reconstructedBoundary)
]);

Map.addLayer(
  reconstructedFC.style({
    color: '00FFFF',
    fillColor: '00000000',
    width: 3
  }),
  {},
  '12 | Reconstructed Boundary',
  true
);


// ==========================================================
// 11. DISPLAY REFERENCE POINTS
// ==========================================================

Map.addLayer(
  referencePoints.style({
    color: 'FFFFFF',
    fillColor: 'FFFFFF',
    pointSize: 6,
    width: 2
  }),
  {},
  '13 | Reference Points',
  true
);

Map.addLayer(
  ee.FeatureCollection([OB]).style({
    color: 'FF0000',
    fillColor: 'FF0000',
    pointSize: 9,
    width: 2
  }),
  {},
  '14 | OB Reference Point',
  true
);


// ==========================================================
// 12. ADDITIONAL FCC FOOTPRINT
// ==========================================================

Map.addLayer(
  newlyIncluded.selfMask(),
  {
    palette: ['FF9800']
  },
  '15 | Additional FCC Included',
  false
);


// ==========================================================
// 13. FCC OUTSIDE RECONSTRUCTED BOUNDARY
// ==========================================================

Map.addLayer(
  outsideReconstructed.selfMask(),
  {
    palette: ['FF1744']
  },
  '16 | FCC Outside Reconstructed Boundary',
  false
);


// ==========================================================
// 14. AREA COMPARISON CHART
// ==========================================================

var comparisonTable = ee.FeatureCollection([

  ee.Feature(null, {
    boundary: 'Original',
    FCC_area_ha: originalFCC
  }),

  ee.Feature(null, {
    boundary: 'Reconstructed',
    FCC_area_ha: reconstructedFCC
  })

]);

var comparisonChart = ui.Chart.feature.byFeature(
  comparisonTable,
  'boundary',
  ['FCC_area_ha']
)
.setChartType('ColumnChart')
.setOptions({

  title:
    'Historical FCC Footprint by Candidate Boundary',

  hAxis: {
    title: 'Boundary'
  },

  vAxis: {
    title: 'Historical FCC Footprint (ha)',
    minValue: 0
  },

  colors: ['#00796B'],

  legend: {
    position: 'none'
  }

});

print(
  '01C.2G | Boundary comparison chart',
  comparisonChart
);
// ==========================================================
// PHASE 01C.3
// FINAL BOUNDARY QUALITY CONTROL
// BINARY MASK AND AREA CONSISTENCY
// ==========================================================


// ==========================================================
// 01. FIXED ANALYSIS GRID
// ==========================================================

var analysisProjection = ee.Projection(
  'EPSG:32737'
).atScale(30);


// ==========================================================
// 02. BINARY BOUNDARY RASTERIZATION
// ==========================================================

function createBinaryMask(geometry) {

  var fc = ee.FeatureCollection([
    ee.Feature(geometry)
  ]);

  return ee.Image.constant(0)
    .byte()
    .paint(fc, 1)
    .reproject(analysisProjection)
    .eq(1);

}

var maskA = createBinaryMask(originalBoundary);

var maskB = createBinaryMask(
  reconstructedBoundary
);


// ==========================================================
// 03. HISTORICAL FCC FOOTPRINT
// ==========================================================

var historicalFCC = validCollection
  .count()
  .unmask(0, false)
  .gt(0)
  .rename('historical_fcc');


// ==========================================================
// 04. MUTUALLY EXCLUSIVE SPATIAL CLASSES
// ==========================================================

var sharedFCC = historicalFCC
  .and(maskA)
  .and(maskB);

var originalOnlyFCC = historicalFCC
  .and(maskA)
  .and(maskB.not());

var reconstructedOnlyFCC = historicalFCC
  .and(maskB)
  .and(maskA.not());

var outsideBothFCC = historicalFCC
  .and(maskA.not())
  .and(maskB.not());

var insideFinalFCC = historicalFCC
  .and(maskB);

var outsideFinalFCC = historicalFCC
  .and(maskB.not());


// ==========================================================
// 05. AREA STATISTICS
// ==========================================================

var areaHa = ee.Image.pixelArea()
  .divide(10000);

var qualityStack = ee.Image.cat([

  historicalFCC.rename('total_ha'),

  sharedFCC.rename('shared_ha'),

  originalOnlyFCC.rename('original_only_ha'),

  reconstructedOnlyFCC.rename('newly_included_ha'),

  outsideBothFCC.rename('outside_both_ha'),

  insideFinalFCC.rename('inside_ha'),

  outsideFinalFCC.rename('outside_ha')

]).multiply(areaHa);

var qualityStats = qualityStack.reduceRegion({

  reducer: ee.Reducer.sum().unweighted(),

  geometry: searchArea,

  crs: 'EPSG:32737',

  scale: 30,

  maxPixels: 1e10,

  tileScale: 4

});

print(
  '01C.3A | Corrected area statistics (ha)',
  qualityStats
);


// ==========================================================
// 06. AREA CONSISTENCY TEST
// ==========================================================

var totalQA = ee.Number(
  qualityStats.get('total_ha')
);

var insideQA = ee.Number(
  qualityStats.get('inside_ha')
);

var outsideQA = ee.Number(
  qualityStats.get('outside_ha')
);

var areaResidual = totalQA
  .subtract(insideQA.add(outsideQA))
  .abs();

print(
  '01C.3B | Area residual (ha)',
  areaResidual
);

print(
  '01C.3C | Area consistency status',
  ee.Algorithms.If(
    areaResidual.lt(0.01),
    'PASS',
    'REVIEW'
  )
);

print(
  '01C.3D | Corrected capture percentage',
  insideQA.divide(totalQA.max(1))
    .multiply(100)
);


// ==========================================================
// 07. SPATIAL VERIFICATION MAP
// ==========================================================

// Clear previous map layers only.

Map.layers().reset();

Map.setOptions('SATELLITE');
Map.centerObject(searchArea, 9);


// GREEN — FCC INSIDE RECONSTRUCTED BOUNDARY

Map.addLayer(
  insideFinalFCC
    .selfMask()
    .clip(searchArea),
  {
    palette: ['00E676']
  },
  '01 | FCC Inside Boundary',
  true
);


// RED — FCC OUTSIDE RECONSTRUCTED BOUNDARY

Map.addLayer(
  outsideFinalFCC
    .selfMask()
    .clip(searchArea),
  {
    palette: ['FF1744']
  },
  '02 | FCC Outside Boundary',
  true
);


// ORANGE — ADDITIONAL FCC CAPTURED

Map.addLayer(
  reconstructedOnlyFCC
    .selfMask()
    .clip(searchArea),
  {
    palette: ['FF9800']
  },
  '03 | Newly Included FCC',
  false
);


// ORIGINAL BOUNDARY

Map.addLayer(
  originalFC.style({
    color: 'FFFF00',
    fillColor: '00000000',
    width: 2
  }),
  {},
  '04 | Original Boundary',
  false
);


// RECONSTRUCTED BOUNDARY

Map.addLayer(
  reconstructedFC.style({
    color: '00FFFF',
    fillColor: '00000000',
    width: 3
  }),
  {},
  '05 | Reconstructed Boundary',
  true
);


// SEARCH AREA

Map.addLayer(
  searchBoundary.style({
    color: 'FFFFFF',
    fillColor: '00000000',
    width: 1
  }),
  {},
  '06 | Search Area',
  true
);


// REFERENCE POINTS

Map.addLayer(
  referencePoints.style({
    color: 'FFFFFF',
    fillColor: 'FFFFFF',
    pointSize: 6,
    width: 2
  }),
  {},
  '07 | Reference Points',
  false
);
// ==========================================================
// PHASE 01C.4
// MAINLAND AND MAFIA ISLAND SEPARATION
// ==========================================================


// ==========================================================
// 01. LOAD ADMINISTRATIVE BOUNDARIES
// ==========================================================

var admin2 = ee.FeatureCollection(
  'WM/geoLab/geoBoundaries/600/ADM2'
)
.filterBounds(searchArea)
.filter(ee.Filter.eq('shapeGroup', 'TZA'));

print(
  '01C.4A | Administrative unit count',
  admin2.size()
);

print(
  '01C.4B | Administrative unit names',
  admin2.aggregate_array('shapeName').distinct()
);

print(
  '01C.4C | Administrative features',
  admin2
);


// ==========================================================
// 02. IDENTIFY MAFIA DISTRICT
// ==========================================================

var adminNamed = admin2.map(function(feature) {

  return feature.set(
    'name_upper',
    ee.String(feature.get('shapeName'))
      .toUpperCase()
  );

});

var mafia = adminNamed.filter(
  ee.Filter.stringContains('name_upper', 'MAFIA')
);

print(
  '01C.4D | Mafia feature count',
  mafia.size()
);

print(
  '01C.4E | Mafia boundary',
  mafia
);


// ==========================================================
// 03. ADMINISTRATIVE BINARY MASKS
// ==========================================================

function adminBinaryMask(collection) {

  return ee.Image.constant(0)
    .byte()
    .paint(collection, 1)
    .reproject(analysisProjection)
    .eq(1);

}

var adminCoverage = adminBinaryMask(admin2);

var mafiaMask = adminBinaryMask(mafia);

var otherAdminMask = adminCoverage
  .and(mafiaMask.not());

var unassignedMask = adminCoverage.not();


// ==========================================================
// 04. HISTORICAL FCC CLASSIFICATION
// ==========================================================

var mafiaFCC = historicalFCC
  .and(mafiaMask);

var otherAdminFCC = historicalFCC
  .and(otherAdminMask);

var unassignedFCC = historicalFCC
  .and(unassignedMask);


// ==========================================================
// 05. CLASSIFY FCC OUTSIDE CYAN BOUNDARY
// ==========================================================

var outsideMafia = outsideFinalFCC
  .and(mafiaMask);

var outsideOtherAdmin = outsideFinalFCC
  .and(otherAdminMask);

var outsideUnassigned = outsideFinalFCC
  .and(unassignedMask);


// ==========================================================
// 06. AREA STATISTICS
// ==========================================================

var adminStack = ee.Image.cat([

  historicalFCC.rename(
    'total_historical_fcc_ha'
  ),

  mafiaFCC.rename(
    'mafia_fcc_ha'
  ),

  otherAdminFCC.rename(
    'other_admin_fcc_ha'
  ),

  unassignedFCC.rename(
    'unassigned_fcc_ha'
  ),

  outsideFinalFCC.rename(
    'total_outside_ha'
  ),

  outsideMafia.rename(
    'outside_mafia_ha'
  ),

  outsideOtherAdmin.rename(
    'outside_other_admin_ha'
  ),

  outsideUnassigned.rename(
    'outside_unassigned_ha'
  )

]).multiply(ee.Image.pixelArea().divide(10000));

var adminStats = adminStack.reduceRegion({

  reducer: ee.Reducer.sum().unweighted(),

  geometry: searchArea,

  crs: TARGET_CRS,

  scale: SCALE,

  maxPixels: 1e10,

  tileScale: 4

});

print(
  '01C.4F | Administrative FCC statistics (ha)',
  adminStats
);


// ==========================================================
// 07. AREA CONSISTENCY
// ==========================================================

var adminTotal = ee.Number(
  adminStats.get('total_historical_fcc_ha')
);

var adminSum = ee.Number(
  adminStats.get('mafia_fcc_ha')
)
.add(
  ee.Number(adminStats.get('other_admin_fcc_ha'))
)
.add(
  ee.Number(adminStats.get('unassigned_fcc_ha'))
);

var adminResidual = adminTotal
  .subtract(adminSum)
  .abs();

print(
  '01C.4G | Administrative area residual (ha)',
  adminResidual
);

print(
  '01C.4H | Administrative QA',
  ee.Algorithms.If(
    mafia.size().gt(0)
      .and(adminResidual.lt(0.01)),
    'PASS',
    'REVIEW'
  )
);


// ==========================================================
// 08. SPATIAL VISUALIZATION
// ==========================================================

Map.layers().reset();

Map.setOptions('SATELLITE');

Map.centerObject(searchArea, 9);


// GREEN — FCC INSIDE CYAN BOUNDARY

Map.addLayer(
  insideFinalFCC.selfMask().clip(searchArea),
  {
    palette: ['00E676']
  },
  '01 | FCC Inside Cyan Boundary',
  true
);


// RED — OUTSIDE FCC IN OTHER ADMIN UNITS

Map.addLayer(
  outsideOtherAdmin.selfMask().clip(searchArea),
  {
    palette: ['FF1744']
  },
  '02 | Outside FCC - Other Admin Units',
  true
);


// PURPLE — MAFIA FCC

Map.addLayer(
  mafiaFCC.selfMask().clip(searchArea),
  {
    palette: ['E040FB']
  },
  '03 | Mafia FCC',
  true
);


// ORANGE — UNASSIGNED FCC

Map.addLayer(
  unassignedFCC.selfMask().clip(searchArea),
  {
    palette: ['FF9800']
  },
  '04 | Unassigned FCC',
  true
);


// ADMINISTRATIVE BOUNDARIES

Map.addLayer(
  admin2.style({
    color: 'FFFFFF',
    fillColor: '00000000',
    width: 1
  }),
  {},
  '05 | Administrative Boundaries',
  true
);


// MAFIA BOUNDARY

Map.addLayer(
  mafia.style({
    color: 'FF00FF',
    fillColor: '00000000',
    width: 2
  }),
  {},
  '06 | Mafia Boundary',
  true
);


// RECONSTRUCTED DELTA BOUNDARY

Map.addLayer(
  reconstructedFC.style({
    color: '00FFFF',
    fillColor: '00000000',
    width: 2
  }),
  {},
  '07 | Delta Reference Boundary',
  true
);


// PROVISIONAL SEARCH AREA

Map.addLayer(
  searchBoundary.style({
    color: 'FFFF00',
    fillColor: '00000000',
    width: 1
  }),
  {},
  '08 | Search Area',
  false
);


// ==========================================================
// END OF PHASE 01C.4
// ==========================================================

// ==========================================================
// END OF PHASE 01C.3
// ==========================================================
// ==========================================================
// END OF PHASE 01C.2
// ==========================================================
// ==========================================================
// END OF PHASE 01C.1
// ==========================================================


// ============================================================================
// DAR FLOODWATCH | PHASE 02 | VERSION 01
// Rainfall Analysis & Extreme Event Characterization
// Google Earth Engine JavaScript Code Editor
// RESOURCE OPTIMIZED EDITION
// ============================================================================


// ============================================================================
// 01. PROJECT CONFIGURATION
// ============================================================================

var CONFIG = {
  MODE: 'EVENT',                    // QA | EVENT | BASELINE | CHIRPS
  EXPORT_PRODUCTS: true,
  DRIVE_FOLDER: 'DAR_FLOODWATCH_PHASE_02',
  YEAR: 2026,
  BASELINE_FIRST: 2001,
  BASELINE_LAST: 2025,
  MIN_BASELINE_YEARS: 20,
  MIN_VALID_AREA_FRACTION: 0.9999,
  WET_RATE_MM_H: 1,
  SAR_ORBIT: 6,
  SAR_PASS: 'DESCENDING',
  SAR_PLATFORM: 'C'
};

var AOI = ee.FeatureCollection(table).geometry();

var GPM = ee.ImageCollection(
  'NASA/GPM_L3/IMERG_V07'
).select('precipitation');

var CHIRPS = ee.ImageCollection(
  'UCSB-CHG/CHIRPS/DAILY'
).select('precipitation');

var STEP = 30 * 60 * 1000;
var DAY = 48 * STEP;
var EAT = 3 * 60 * 60 * 1000;
var TZ = 'Africa/Dar_es_Salaam';
var MISSING = -9999;


// ============================================================================
// 02. TEMPORAL CONFIGURATION
// ============================================================================

function eatMidnight(year, day) {
  return Date.UTC(year, 11, day) - EAT;
}

var PRE_START = eatMidnight(CONFIG.YEAR, 1);
var EVENT_START = eatMidnight(CONFIG.YEAR, 15);
var EVENT_END = eatMidnight(CONFIG.YEAR, 21);

function timeText(ms) {
  return new Date(ms + EAT)
    .toISOString()
    .slice(0, 16)
    .replace('T', ' ');
}

function serverTime(ms) {
  return ee.Date(ms).format(
    'yyyy-MM-dd HH:mm', TZ
  );
}

function labelWindow(s, e) {
  return timeText(s) + ' to ' +
    timeText(e) + ' EAT (end exclusive)';
}

function sourceWindow(source, s, e) {
  return source
    .filterDate(ee.Date(s), ee.Date(e))
    .sort('system:time_start');
}


// ============================================================================
// 03. STUDY AREA VISUALIZATION
// ============================================================================

Map.setOptions('SATELLITE');

Map.centerObject(AOI, 10);

Map.addLayer(
  ee.FeatureCollection(table).style({
    color: '00FFFF',
    fillColor: '00000000',
    width: 2
  }),
  {},
  'Dar es Salaam administrative AOI',
  true
);

print('==================================================');
print('DAR FLOODWATCH — PHASE 02');
print('==================================================');

print('Execution mode', CONFIG.MODE);

print('Project configuration', CONFIG);

print('AOI area (km2)',
  AOI.area(1).divide(1e6));

print('Requested pre-event window',
  labelWindow(PRE_START, EVENT_START));

print('Requested event window',
  labelWindow(EVENT_START, EVENT_END));

print('Time interpretation: EAT UTC+3');
print('All end times are exclusive.');


// ============================================================================
// 02A. TEMPORAL QUALITY CONTROL
// ============================================================================

// Checks exact half-hour slots, duplicates,
// gaps, off-grid timestamps and contiguous coverage.
// Missing rainfall is not replaced with zero.

function auditTimes(times, start, end) {

  var counts = {};
  var offGrid = [];
  var missing = [];
  var duplicate = [];
  var prefix = 0;
  var stopped = false;

  var expected = Math.round(
    (end - start) / STEP
  );

  times.forEach(function(t) {

    if (
      t < start ||
      t >= end ||
      (t - start) % STEP !== 0
    ) {

      offGrid.push(t);

    } else {

      counts[t] = (counts[t] || 0) + 1;

    }

  });

  for (var i = 0; i < expected; i++) {

    var t = start + i * STEP;
    var n = counts[t] || 0;

    if (n === 0) missing.push(t);

    if (n > 1) duplicate.push(t);

    if (n !== 1) stopped = true;

    if (!stopped) prefix++;

  }

  var validUnique = expected -
    missing.length - duplicate.length;

  return {

    expected_slots: expected,

    actual_images: times.length,

    unique_valid_slots: validUnique,

    missing_slots: missing.length,

    duplicated_slots: duplicate.length,

    off_grid_images: offGrid.length,

    completeness_pct:
      100 * validUnique / expected,

    contiguous_prefix_slots: prefix,

    contiguous_prefix_hours: prefix / 2,

    prefix_end_exclusive_EAT:
      timeText(start + prefix * STEP),

    first_missing_EAT:
      missing.slice(0, 12).map(timeText),

    first_duplicate_EAT:
      duplicate.slice(0, 12).map(timeText),

    first_off_grid_EAT:
      offGrid.slice(0, 12).map(timeText),

    status:
      validUnique === expected &&
      !offGrid.length
      ? 'COMPLETE'
      : 'PARTIAL_OR_INVALID'

  };

}


// ============================================================================
// 04. DATA ACQUISITION
// ============================================================================

var rawPre = sourceWindow(
  GPM,
  PRE_START,
  EVENT_START
);

var rawEvent = sourceWindow(
  GPM,
  EVENT_START,
  EVENT_END
);


// ============================================================================
// 05. SENTINEL-1 ACQUISITION VERIFICATION
// ============================================================================

var sar = ee.ImageCollection(
  'COPERNICUS/S1_GRD'
)

  .filterBounds(AOI)

  .filterDate(
    ee.Date(EVENT_START),
    ee.Date(EVENT_START + DAY)
  )

  .filter(ee.Filter.eq(
    'instrumentMode', 'IW'
  ))

  .filter(ee.Filter.eq(
    'resolution_meters', 10
  ))

  .filter(ee.Filter.eq(
    'relativeOrbitNumber_start',
    CONFIG.SAR_ORBIT
  ))

  .filter(ee.Filter.eq(
    'orbitProperties_pass',
    CONFIG.SAR_PASS
  ))

  .filter(ee.Filter.eq(
    'platform_number',
    CONFIG.SAR_PLATFORM
  ))

  .filter(ee.Filter.listContains(
    'transmitterReceiverPolarisation',
    'VV'
  ))

  .filter(ee.Filter.listContains(
    'transmitterReceiverPolarisation',
    'VH'
  ));


// ============================================================================
// 06. DATA INVENTORY
// ============================================================================

var inventory = ee.Dictionary({

  pre_times:
    rawPre.aggregate_array('system:time_start'),

  event_times:
    rawEvent.aggregate_array('system:time_start'),

  pre_product_status:
    rawPre.aggregate_histogram('status'),

  event_product_status:
    rawEvent.aggregate_histogram('status'),

  sar_times:
    sar.aggregate_array('system:time_start'),

  sar_ids:
    sar.aggregate_array('system:index')

});


// ============================================================================
// 07. NATIVE GRID SPATIAL FUNCTIONS
// ============================================================================

// Rainfall depth = rainfall rate (mm/h) × 0.5 hours.

function toDepth(image) {

  image = ee.Image(image);

  var rate = image.select('precipitation');

  return rate

    .updateMask(rate.gte(0))

    .multiply(0.5)

    .rename('rain_mm')

    .toFloat()

    .copyProperties(image, [
      'system:time_start',
      'status'
    ]);

}


function numberOrZero(value) {

  return ee.Number(

    ee.Algorithms.If(

      ee.Algorithms.IsEqual(value, null),

      0,

      value

    )

  );

}


function nativeGrid(source, date) {

  return ee.Image(

    source.filterDate(

      date,

      ee.Date(date).advance(1, 'day')

    ).first()

  )

    .select('precipitation')

    .projection()

    .getInfo();

}


function regionSum(image, grid) {

  return image.reduceRegion({

    reducer: ee.Reducer.sum(),

    geometry: AOI,

    crs: grid.crs,

    crsTransform: grid.transform,

    maxPixels: 1e7,

    tileScale: 2

  });

}


function areaReference(grid) {

  return numberOrZero(

    regionSum(

      ee.Image.pixelArea().rename('area'),

      grid

    ).get('area')

  );

}


// ============================================================================
// 08. SPATIAL QUALITY ASSESSMENT
// ============================================================================

// Native-grid area-weighted rainfall statistics.

function spatialStats(image, grid, areaTotal) {

  var rain = ee.Image(image)
    .select([0], ['value']);

  var pa = ee.Image.pixelArea();

  var stats = regionSum(

    rain.multiply(pa)
      .rename('weighted')

      .addBands(

        pa.updateMask(rain.mask())
          .rename('valid_area')

      ),

    grid

  );

  var validArea = numberOrZero(
    stats.get('valid_area')
  );

  var fraction = validArea

    .divide(areaTotal.max(1))

    .min(1);

  var okay = fraction

    .gte(CONFIG.MIN_VALID_AREA_FRACTION)

    .and(validArea.gt(0));

  var mean = numberOrZero(
    stats.get('weighted')
  )

    .divide(validArea.max(1));

  return ee.Dictionary({

    valid_area_pct:
      fraction.multiply(100),

    spatial_qa:
      ee.Algorithms.If(
        okay,
        'PASS',
        'INSUFFICIENT_VALID_AREA'
      ),

    qa_valid:
      ee.Number(
        ee.Algorithms.If(okay, 1, 0)
      ),

    mean_mm:
      ee.Algorithms.If(okay, mean, null),

    qa_mm:
      ee.Algorithms.If(okay, mean, MISSING)

  });

}


function emptyRain() {

  return ee.Image.constant(0)

    .rename('rain_mm')

    .toFloat()

    .updateMask(ee.Image.constant(0));

}


// ============================================================================
// 09. SERVER-SIDE TEMPORAL VALIDATION
// ============================================================================

function exactWindow(raw, start, end, step) {

  start = ee.Number(start);

  end = ee.Number(end);

  var expected = end

    .subtract(start)

    .divide(step)

    .round();

  var expectedTimes = ee.List.sequence(

    start,

    end.subtract(step),

    step

  );

  var actualTimes = ee.List(
    raw.aggregate_array('system:time_start')
  );

  var distinct = actualTimes.distinct();

  var missingCount = expectedTimes

    .removeAll(distinct)

    .size();

  var extraCount = distinct

    .removeAll(expectedTimes)

    .size();

  var duplicateCount = actualTimes

    .size()

    .subtract(distinct.size());

  var good = raw.size()

    .eq(expected)

    .and(missingCount.eq(0))

    .and(extraCount.eq(0))

    .and(duplicateCount.eq(0));

  return ee.Dictionary({

    expected: expected,

    actual: raw.size(),

    missing: missingCount,

    duplicate: duplicateCount,

    off_grid: extraCount,

    good: good

  });

}


// ============================================================================
// 10. RAINFALL ACCUMULATION
// ============================================================================

// A pixel must have valid observations
// for all required rainfall intervals.

function completeDepth(
  raw,
  expected,
  temporalGood,
  daily
) {

  var processed = daily

    ? raw.map(function(img) {

        var precipitation = ee.Image(img)
          .select('precipitation');

        return precipitation

          .updateMask(
            precipitation.gte(0)
          )

          .rename('rain_mm')

          .toFloat();

      })

    : raw.map(toDepth);


  var safe = processed.merge(

    ee.ImageCollection.fromImages([
      emptyRain()
    ])

  );

  var sum = safe.sum()
    .rename('rain_mm');

  var count = safe.count()
    .unmask(0);

  var result = sum.updateMask(
    count.eq(expected)
  );

  return ee.Image(

    ee.Algorithms.If(

      temporalGood,

      result,

      emptyRain()

    )

  );

}


// ============================================================================
// 11. RAINFALL PERIOD SUMMARY
// ============================================================================

function periodSummary(
  name,
  s,
  e,
  grid,
  areaTotal
) {

  var raw = sourceWindow(GPM, s, e);

  var qc = exactWindow(
    raw, s, e, STEP
  );

  var image = completeDepth(

    raw,

    qc.getNumber('expected'),

    qc.get('good'),

    false

  );

  return ee.Feature(

    null,

    spatialStats(image, grid, areaTotal)

  )

    .set(qc)

    .set({

      period: name,

      start_EAT: serverTime(s),

      end_exclusive_EAT: serverTime(e),

      start_ms: s,

      end_ms: e,

      hours: (e - s) / 3600000

    });

}


// ============================================================================
// 12. EXPORT FUNCTIONS
// ============================================================================

function exportTable(table, name) {

  if (!CONFIG.EXPORT_PRODUCTS) return;

  Export.table.toDrive({

    collection: table,

    description: name,

    folder: CONFIG.DRIVE_FOLDER,

    fileNamePrefix: name,

    fileFormat: 'CSV'

  });

}


function exportRaster(image, name, grid) {

  if (!CONFIG.EXPORT_PRODUCTS) return;

  Export.image.toDrive({

    image: ee.Image(image)

      .clip(AOI)

      .toFloat()

      .unmask(MISSING, false),

    description: name,

    folder: CONFIG.DRIVE_FOLDER,

    fileNamePrefix: name,

    region: AOI,

    crs: grid.crs,

    crsTransform: grid.transform,

    maxPixels: 1e8,

    fileFormat: 'GeoTIFF',

    formatOptions: {

      cloudOptimized: true,

      noData: MISSING

    }

  });

}


// ============================================================================
// 13. RAINFALL VISUALIZATION
// ============================================================================

var depthVis = {

  min: 0,

  max: 200,

  palette: [

    'ffffff',

    'bce0f4',

    '69b6df',

    '2776b9',

    '22418c',

    '561c78'

  ]

};

var rainTitle = 'AOI area-weighted mean rainfall';


// ============================================================================
// 02B. HALF-HOURLY RAINFALL TIME SERIES
// ============================================================================

function makeSeries(raw, grid, areaTotal) {

  return ee.FeatureCollection(

    raw.toList(raw.size()).map(function(obj) {

      var img = ee.Image(obj);

      var time = ee.Number(
        img.get('system:time_start')
      );

      var s = spatialStats(

        toDepth(img),

        grid,

        areaTotal

      );

      var okay = s.getNumber('qa_valid')
        .eq(1);

      return ee.Feature(null, s)

        .set({

          t_ms: time,

          start_EAT: serverTime(time),

          end_exclusive_EAT:
            serverTime(time.add(STEP)),

          product_status:
            img.get('status'),

          mean_rate_mm_h:

            ee.Algorithms.If(

              okay,

              s.getNumber('qa_mm')
                .multiply(2),

              null

            )

        });

    })

  ).sort('t_ms');

}


// ============================================================================
// 14. VALID RAINFALL SUMMATION
// ============================================================================

function sumValues(values) {

  var list = ee.List(values);

  var minValue = ee.Number(

    list.reduce(ee.Reducer.min())

  );

  var ok = minValue.gte(0);

  return ee.Dictionary({

    good: ok,

    value:

      ee.Algorithms.If(

        ok,

        list.reduce(ee.Reducer.sum()),

        null

      ),

    qa_value:

      ee.Algorithms.If(

        ok,

        list.reduce(ee.Reducer.sum()),

        MISSING

      )

  });

}


// ============================================================================
// 02D–02E. HOURLY AND DAILY RAINFALL
// ============================================================================

// Partial final hours/days are explicitly flagged.

function bucketTable(
  values,
  count,
  size,
  start
) {

  var indices = ee.List.sequence(

    0,

    count - 1,

    size

  );

  return ee.FeatureCollection(

    indices.map(function(i) {

      i = ee.Number(i);

      var last = i.add(size).min(count);

      var n = last.subtract(i);

      var q = sumValues(

        ee.List(values).slice(i, last)

      );

      var full = n.eq(size);

      var from = ee.Number(start)

        .add(i.multiply(STEP));

      var to = ee.Number(start)

        .add(last.multiply(STEP));

      return ee.Feature(null, {

        start_ms: from,

        start_EAT: serverTime(from),

        end_exclusive_EAT: serverTime(to),

        hours_observed: n.divide(2),

        expected_intervals: size,

        observed_intervals: n,

        temporal_status:

          ee.Algorithms.If(

            full,

            'COMPLETE_BUCKET',

            'PARTIAL_BUCKET'

          ),

        spatial_status:

          ee.Algorithms.If(

            q.get('good'),

            'PASS',

            'FAIL'

          ),

        observed_mm: q.get('value'),

        full_bucket_mm:

          ee.Algorithms.If(

            full,

            q.get('value'),

            null

          )

      });

    })

  ).sort('start_ms');

}


// ============================================================================
// 02G. MAXIMUM ROLLING RAINFALL
// ============================================================================

// Calculates maximum rainfall over
// rolling 1h, 3h, 6h and 24h windows.

function rollingPeak(
  values,
  n,
  hours,
  start
) {

  var width = hours * 2;

  if (n < width) {

    return ee.Feature(null, {

      duration_h: hours,

      valid_windows: 0,

      status: 'INSUFFICIENT_TEMPORAL_COVERAGE'

    });

  }


  var rows = ee.FeatureCollection(

    ee.List.sequence(

      0,

      n - width

    ).map(function(i) {

      i = ee.Number(i);

      var q = sumValues(

        ee.List(values).slice(

          i,

          i.add(width)

        )

      );

      var from = ee.Number(start)

        .add(i.multiply(STEP));

      return ee.Feature(null, {

        start_ms: from,

        peak_mm: q.get('qa_value')

      });

    })

  ).filter(ee.Filter.gte('peak_mm', 0));


  var nValid = rows.size();

  var candidates = rows.merge(

    ee.FeatureCollection([

      ee.Feature(null, {

        start_ms: start,

        peak_mm: MISSING

      })

    ])

  );

  var maximum = candidates
    .aggregate_max('peak_mm');

  var winner = candidates

    .filter(ee.Filter.eq(
      'peak_mm', maximum
    ))

    .sort('start_ms')

    .first();

  var best = ee.Feature(winner)
    .toDictionary();

  var from = best.getNumber('start_ms');

  return ee.Feature(null, {

    duration_h: hours,

    valid_windows: nValid,

    possible_windows: n - width + 1,

    status:

      ee.Algorithms.If(

        nValid.gt(0),

        'AVAILABLE',

        'NO_VALID_WINDOWS'

      ),

    peak_mm:

      ee.Algorithms.If(

        nValid.gt(0),

        best.get('peak_mm'),

        null

      ),

    peak_start_EAT:

      ee.Algorithms.If(

        nValid.gt(0),

        serverTime(from),

        null

      ),

    peak_end_exclusive_EAT:

      ee.Algorithms.If(

        nValid.gt(0),

        serverTime(
          from.add(width * STEP)
        ),

        null

      )

  });

}


// ============================================================================
// 15. MAIN EVENT ANALYSIS
// ============================================================================

function eventAnalysis(
  n,
  end,
  sarTimes,
  grid,
  areaTotal
) {

  var raw = sourceWindow(

    GPM,

    EVENT_START,

    end

  );

  var total = completeDepth(

    raw,

    n,

    true,

    false

  );

  var series = makeSeries(

    raw,

    grid,

    areaTotal

  );

  var values = ee.List(
    series.aggregate_array('qa_mm')
  );

  var hourly = bucketTable(

    values,

    n,

    2,

    EVENT_START

  );

  var daily = bucketTable(

    values,

    n,

    48,

    EVENT_START

  );

  var peaks = ee.FeatureCollection(

    [1, 3, 6, 24].map(function(h) {

      return rollingPeak(

        values,

        n,

        h,

        EVENT_START

      );

    })

  );


  // Rainfall threshold crossing.
  // This is NOT evidence of flood onset.

  var wet = series

    .filter(ee.Filter.eq(
      'qa_valid', 1
    ))

    .filter(ee.Filter.gte(

      'mean_rate_mm_h',

      CONFIG.WET_RATE_MM_H

    ));


  print('========================================');

  print('02B | RAINFALL THRESHOLD ASSESSMENT');

  print('========================================');


  print(

    'First threshold crossing within observed event',

    wet.sort('t_ms').limit(1)

  );


  print(

    'Half-hourly spatial QA',

    series.aggregate_histogram('spatial_qa')

  );


  print(

    '02D | Hourly observed rainfall (mm)',

    hourly

  );


  print(

    '02E | Daily observed rainfall (mm)',

    daily

  );


  print(

    '02F | Event accumulation summary',

    spatialStats(total, grid, areaTotal)

  );


  print(

    '02G | Rolling maximum rainfall (mm)',

    peaks

  );


  print(

    'Event duration analysed',

    labelWindow(EVENT_START, end)

  );


  // ========================================================================
  // 02C. ANTECEDENT RAINFALL
  // ========================================================================

  var antecedent = ee.FeatureCollection(

    [1, 3, 7, 14].map(function(days) {

      return periodSummary(

        'antecedent_' + days + 'd',

        EVENT_START - days * DAY,

        EVENT_START,

        grid,

        areaTotal

      );

    })

  );

  print(

    '02C | Antecedent rainfall before December 15',

    antecedent

  );


  // ========================================================================
  // 16. RAINFALL BEFORE AND AFTER SENTINEL-1
  // ========================================================================

  // Uses the exact SAR observation metadata time.
  // The half-hour straddling the acquisition is excluded.

  var sarRows = [];

  if (sarTimes.length === 1) {

    var sarTime = sarTimes[0];

    var beforeEnd = Math.floor(

      sarTime / STEP

    ) * STEP;

    var afterStart = Math.ceil(

      sarTime / STEP

    ) * STEP;


    print(

      'SAR acquisition time EAT',

      timeText(sarTime)

    );


    print(

      'Excluded straddling interval (minutes)',

      (afterStart - beforeEnd) / 60000

    );


    if (

      beforeEnd > EVENT_START &&

      beforeEnd <= end

    ) {

      sarRows.push(

        periodSummary(

          'event_before_SAR_complete_intervals',

          EVENT_START,

          beforeEnd,

          grid,

          areaTotal

        )

      );

    }


    if (afterStart < end) {

      sarRows.push(

        periodSummary(

          'event_after_SAR_complete_intervals',

          afterStart,

          end,

          grid,

          areaTotal

        )

      );

    }


    if (beforeEnd <= end) {

      sarRows.push(

        periodSummary(

          '24h_ending_before_SAR_interval_boundary',

          beforeEnd - DAY,

          beforeEnd,

          grid,

          areaTotal

        )

      );

    }

  } else {

    print(

      'WARNING: SAR acquisition is not unique.'

    );

  }


  var sarTable = ee.FeatureCollection(sarRows);

  if (sarRows.length) {

    print(

      'Rainfall around Sentinel-1 acquisition',

      sarTable

    );

  }


  // ========================================================================
  // 17. SPATIAL RAINFALL DISTRIBUTION
  // ========================================================================

  Map.addLayer(

    total.clip(AOI),

    depthVis,

    'GPM observed event accumulation (mm)',

    true

  );


  // Generate maps for complete observed calendar days.

  var fullDays = Math.floor(n / 48);

  for (var d = 0; d < fullDays; d++) {

    var ds = EVENT_START + d * DAY;

    var di = completeDepth(

      sourceWindow(

        GPM,

        ds,

        ds + DAY

      ),

      48,

      true,

      false

    );

    Map.addLayer(

      di.clip(AOI),

      depthVis,

      'GPM daily (mm) | ' +

        timeText(ds).slice(0, 10),

      false

    );

  }


  // ========================================================================
  // 18. HALF-HOURLY RAINFALL CHART
  // ========================================================================

  print(

    ui.Chart.feature.byFeature(

      series,

      'start_EAT',

      ['mean_rate_mm_h']

    )

    .setChartType('LineChart')

    .setOptions({

      title: 'Half-hourly rainfall intensity | EAT',

      hAxis: {

        title: 'Interval start (EAT)',

        slantedText: true

      },

      vAxis: {

        title: 'Rainfall intensity (mm/h)'

      },

      lineWidth: 1,

      pointSize: 0,

      legend: {

        position: 'none'

      }

    })

  );


  // ========================================================================
  // 19. DAILY RAINFALL CHART
  // ========================================================================

  print(

    ui.Chart.feature.byFeature(

      daily,

      'start_EAT',

      ['observed_mm']

    )

    .setChartType('ColumnChart')

    .setOptions({

      title: 'Daily observed rainfall | final day may be partial',

      hAxis: {

        title: 'Day start (EAT)'

      },

      vAxis: {

        title: rainTitle + ' (mm)'

      },

      legend: {

        position: 'none'

      }

    })

  );


  // ========================================================================
  // 20. SPATIAL COVERAGE PRODUCTS
  // ========================================================================

  var validCounts = raw

    .map(toDepth)

    .count()

    .unmask(0)

    .rename('valid_intervals');


  var stack = total

    .rename('observed_event_mm')

    .addBands(validCounts)

    .addBands(

      validCounts

        .divide(n)

        .multiply(100)

        .rename('pixel_coverage_pct')

    );


  // ========================================================================
  // 21. EXPORT PRODUCT MANIFEST
  // ========================================================================

  var suffix = timeText(end)

    .replace(/[-: ]/g, '');


  var prefix =

    'DFW_' +

    CONFIG.YEAR +

    '_GPM_' +

    suffix +

    '_EAT';


  var manifest = ee.FeatureCollection([

    ee.Feature(

      null,

      spatialStats(total, grid, areaTotal)

    ).set({

      dataset:
        'NASA/GPM_L3/IMERG_V07',

      start_EAT:
        timeText(EVENT_START),

      end_exclusive_EAT:
        timeText(end),

      requested_end_exclusive_EAT:
        timeText(EVENT_END),

      expected_full_event_intervals:
        (EVENT_END - EVENT_START) / STEP,

      observed_contiguous_intervals:
        n,

      event_status:

        end === EVENT_END

          ? 'FULL_TIME_WINDOW'

          : 'PARTIAL_TIME_WINDOW',

      provisional_images:

        raw.filter(ee.Filter.eq(

          'status',

          'provisional'

        )).size(),

      permanent_images:

        raw.filter(ee.Filter.eq(

          'status',

          'permanent'

        )).size(),

      native_crs:

        grid.crs,

      native_transform:

        JSON.stringify(grid.transform)

    })

  ]);


  print(

    '02J | Product manifest',

    manifest

  );


  // ========================================================================
  // 02K. EVENT DATA EXPORTS
  // ========================================================================

  exportTable(

    manifest,

    prefix + '_manifest'

  );

  exportTable(

    series,

    prefix + '_half_hourly'

  );

  exportTable(

    hourly,

    prefix + '_hourly'

  );

  exportTable(

    daily,

    prefix + '_daily'

  );

  exportTable(

    peaks,

    prefix + '_rolling_peaks'

  );

  exportTable(

    antecedent,

    prefix + '_antecedent'

  );

  if (sarRows.length) {

    exportTable(

      sarTable,

      prefix + '_SAR_timing'

    );

  }

  exportRaster(

    stack,

    prefix + '_event_native',

    grid

  );

}


// ============================================================================
// 02H. HISTORICAL RAINFALL CLIMATOLOGY
// ============================================================================

// Compares the same local-calendar start
// and exact duration for every historical year.

function baselineAnalysis(
  n,
  end,
  grid,
  areaTotal
) {

  var years = ee.List.sequence(

    CONFIG.BASELINE_FIRST,

    CONFIG.BASELINE_LAST

  );


  var current = completeDepth(

    sourceWindow(

      GPM,

      EVENT_START,

      end

    ),

    n,

    true,

    false

  );


  var currentStats = spatialStats(

    current,

    grid,

    areaTotal

  );


  var currentValid = currentStats

    .getNumber('qa_valid')

    .eq(1);


  var currentMean = currentStats

    .getNumber('qa_mm');


  var annual = ee.ImageCollection.fromImages(

    years.map(function(y) {

      y = ee.Number(y);


      var s = ee.Date.fromYMD(

        y,

        12,

        15

      )

      .advance(-3, 'hour')

      .millis();


      var e = s.add(n * STEP);


      var raw = sourceWindow(

        GPM,

        s,

        e

      );


      var qc = exactWindow(

        raw,

        s,

        e,

        STEP

      );


      return completeDepth(

        raw,

        n,

        qc.get('good'),

        false

      )

      .set(qc)

      .set({

        year: y,

        start_ms: s,

        end_ms: e,

        permanent_count:

          raw.filter(ee.Filter.eq(

            'status',

            'permanent'

          )).size(),

        provisional_count:

          raw.filter(ee.Filter.eq(

            'status',

            'provisional'

          )).size()

      });

    })

  );


  // ========================================================================
  // 22. HISTORICAL ANNUAL QUALITY ASSESSMENT
  // ========================================================================

  var table = ee.FeatureCollection(

    annual.toList(years.size())

      .map(function(obj) {

        var img = ee.Image(obj);

        var stats = spatialStats(

          img,

          grid,

          areaTotal

        );

        return ee.Feature(null, stats)

          .set(img.toDictionary([

            'year',

            'expected',

            'actual',

            'missing',

            'duplicate',

            'off_grid',

            'good',

            'permanent_count',

            'provisional_count'

          ]))

          .set({

            start_EAT:

              serverTime(img.get('start_ms')),

            end_exclusive_EAT:

              serverTime(img.get('end_ms'))

          });

      })

  ).sort('year');


  var valid = table.filter(

    ee.Filter.eq('qa_valid', 1)

  );


  var validN = valid.size();


  var compareOK = currentValid.and(

    validN.gte(CONFIG.MIN_BASELINE_YEARS)

  );


  var avg = numberOrZero(

    valid.aggregate_mean('qa_mm')

  );


  var rank = valid

    .filter(ee.Filter.lte(

      'qa_mm',

      currentMean

    ))

    .size()

    .divide(validN.max(1))

    .multiply(100);


  // ========================================================================
  // 02I. RAINFALL ANOMALY AND EMPIRICAL PERCENTILE
  // ========================================================================

  var summary = ee.Feature(null, {

    start_EAT:
      timeText(EVENT_START),

    end_exclusive_EAT:
      timeText(end),

    hours:
      n / 2,

    valid_baseline_years:
      validN,

    required_baseline_years:
      CONFIG.MIN_BASELINE_YEARS,

    current_mm:

      ee.Algorithms.If(

        currentValid,

        currentMean,

        null

      ),

    baseline_mean_mm:

      ee.Algorithms.If(

        compareOK,

        avg,

        null

      ),

    anomaly_mm:

      ee.Algorithms.If(

        compareOK,

        currentMean.subtract(avg),

        null

      ),

    anomaly_pct:

      ee.Algorithms.If(

        compareOK.and(avg.gt(0)),

        currentMean

          .subtract(avg)

          .divide(avg.max(1e-12))

          .multiply(100),

        null

      ),

    empirical_percentile_leq:

      ee.Algorithms.If(

        compareOK,

        rank,

        null

      ),

    status:

      ee.Algorithms.If(

        compareOK,

        'COMPARISON_AVAILABLE',

        'INSUFFICIENT_QA'

      ),

    percentile_definition:

      '100 x fraction of valid historical windows <= current',

    caveat:

      '2026 provisional versus historical product status; not a return period'

  });


  print(

    '02H | Historical baseline QA (2001–2025)',

    table

  );


  print(

    '02I | Rainfall anomaly and empirical percentile',

    summary

  );


  print(

    'Valid historical baseline years',

    validN

  );


  // ========================================================================
  // 23. HISTORICAL RAINFALL CHART
  // ========================================================================

  print(

    ui.Chart.feature.byFeature(

      table,

      'year',

      ['mean_mm']

    )

    .setChartType('ColumnChart')

    .setOptions({

      title:

        'Historical IMERG — identical calendar window and duration',

      hAxis: {

        title: 'Year'

      },

      vAxis: {

        title: rainTitle + ' (mm)'

      },

      legend: {

        position: 'none'

      }

    })

  );


  // ========================================================================
  // 24. HISTORICAL SPATIAL COMPARISON
  // ========================================================================

  var validYears = ee.List(

    valid.aggregate_array('year')

  );


  var spatialAnnual = annual

    .filter(ee.Filter.inList(

      'year',

      validYears

    ))

    .merge(

      ee.ImageCollection.fromImages([

        emptyRain()

      ])

    );


  var pixelN = spatialAnnual

    .count()

    .unmask(0)

    .rename('baseline_valid_years');


  var mean = spatialAnnual

    .mean()

    .rename('baseline_mean_mm')

    .updateMask(

      pixelN.gte(CONFIG.MIN_BASELINE_YEARS)

    );


  var anomaly = current

    .subtract(mean)

    .rename('anomaly_mm');


  var pct = anomaly

    .divide(

      mean.updateMask(mean.gt(0))

    )

    .multiply(100)

    .rename('anomaly_pct');


  var leq = spatialAnnual

    .map(function(img) {

      return ee.Image(img)

        .lte(current)

        .rename('leq');

    })

    .sum()

    .divide(pixelN.max(1))

    .multiply(100)

    .rename('empirical_percentile_leq')

    .updateMask(

      pixelN.gte(CONFIG.MIN_BASELINE_YEARS)

    )

    .updateMask(current.mask());


  var qualityMask = ee.Image.constant(

    ee.Number(

      ee.Algorithms.If(

        compareOK,

        1,

        0

      )

    )

  );


  var products = current

    .rename('observed_event_mm')

    .addBands(mean)

    .addBands(anomaly)

    .addBands(pct)

    .addBands(leq)

    .updateMask(qualityMask)

    .addBands(pixelN);


  // ========================================================================
  // 25. RAINFALL ANOMALY MAP
  // ========================================================================

  Map.addLayer(

    anomaly.updateMask(qualityMask).clip(AOI),

    {

      min: -100,

      max: 100,

      palette: [

        '9b6027',

        'ffffff',

        '1365ac'

      ]

    },

    'GPM same-duration rainfall anomaly (mm)',

    true

  );


  // ========================================================================
  // 26. EMPIRICAL PERCENTILE MAP
  // ========================================================================

  Map.addLayer(

    leq.updateMask(qualityMask).clip(AOI),

    {

      min: 0,

      max: 100,

      palette: [

        'ffffff',

        '80b9e1',

        '0a3270'

      ]

    },

    'GPM empirical rainfall percentile',

    false

  );


  // ========================================================================
  // 27. HISTORICAL PRODUCTS EXPORT
  // ========================================================================

  var prefix =

    'DFW_' +

    CONFIG.YEAR +

    '_GPM_BASELINE_' +

    timeText(end).replace(/[-: ]/g, '') +

    '_EAT';


  exportTable(

    table,

    prefix + '_annual'

  );


  exportTable(

    ee.FeatureCollection([summary]),

    prefix + '_summary'

  );


  exportRaster(

    products,

    prefix + '_native',

    grid

  );

}



// ============================================================================
// 28. SUPPLEMENTARY CHIRPS CLIMATOLOGY
// VERSION 02 — FIXED COMMON SPATIAL COVERAGE
// ============================================================================

function chirpsAnalysis() {

  var grid = nativeGrid(
    CHIRPS,
    '2001-01-01'
  );

  var areaTotal = areaReference(grid);

  var years = ee.List.sequence(
    CONFIG.BASELINE_FIRST,
    CONFIG.BASELINE_LAST
  );

  var numberOfYears = years.size();


  // ========================================================================
  // 01. ANNUAL RAINFALL ACCUMULATION
  // ========================================================================

  var annual = ee.ImageCollection.fromImages(

    years.map(function(y) {

      y = ee.Number(y);

      var s = ee.Date.fromYMD(
        y, 12, 15
      ).millis();

      var e = ee.Number(s).add(
        6 * DAY
      );

      var raw = sourceWindow(
        CHIRPS, s, e
      );

      var qc = exactWindow(
        raw, s, e, DAY
      );

      var image = completeDepth(
        raw,
        6,
        qc.get('good'),
        true
      );

      return image

        .set(qc)

        .set({

          year: y,

          first_dataset_date: 'December 15',

          last_dataset_date: 'December 20'

        });

    })

  );


  // ========================================================================
  // 02. COMMON VALID SPATIAL MASK
  // ========================================================================

  var commonMask = annual

    .select('rain_mm')

    .count()

    .unmask(0)

    .eq(numberOfYears)

    .selfMask()

    .rename('common_valid_mask')

    .setDefaultProjection(
      grid.crs,
      grid.transform
    );


  // ========================================================================
  // 03. COMMON SPATIAL COVERAGE ASSESSMENT
  // ========================================================================

  var commonAreaImage = ee.Image.pixelArea()

    .updateMask(commonMask)

    .rename('area');

  var commonArea = numberOrZero(

    regionSum(
      commonAreaImage,
      grid
    ).get('area')

  );

  var commonCoverage = commonArea

    .divide(areaTotal.max(1))

    .multiply(100);


  // Project-specific minimum AOI coverage.
  // Additional QA is performed on the fixed common mask.

  var minimumCommonCoverage = 95;

  var coverageOK = commonCoverage

    .gte(minimumCommonCoverage)

    .and(commonArea.gt(0));


  print('========================================');

  print('CHIRPS — COMMON SPATIAL COVERAGE QA');

  print('========================================');


  print(
    'Expected historical years',
    numberOfYears
  );

  print(
    'Native-grid AOI area (km2)',
    areaTotal.divide(1e6)
  );

  print(
    'Common valid area (km2)',
    commonArea.divide(1e6)
  );

  print(
    'Common spatial coverage (%)',
    commonCoverage
  );

  print(
    'Minimum required common coverage (%)',
    minimumCommonCoverage
  );

  print(

    'Common coverage QA',

    ee.Algorithms.If(

      coverageOK,

      'PASS',

      'FAIL'

    )

  );


  // ========================================================================
  // 04. HISTORICAL RAINFALL STATISTICS
  // ========================================================================

  var table = ee.FeatureCollection(

    annual.toList(numberOfYears)

      .map(function(obj) {

        var img = ee.Image(obj);

        var maskedImage = img.updateMask(
          commonMask
        );

        var stats = spatialStats(

          maskedImage,

          grid,

          commonArea

        );

        var spatialOK = stats

          .getNumber('qa_valid')

          .eq(1);

        var temporalOK = ee.Number(

          img.get('good')

        ).eq(1);

        var finalOK = spatialOK

          .and(temporalOK)

          .and(coverageOK);


        return ee.Feature(null, stats)

          .set(img.toDictionary([

            'year',

            'expected',

            'actual',

            'missing',

            'duplicate',

            'off_grid',

            'good',

            'first_dataset_date',

            'last_dataset_date'

          ]))

          .set({

            common_AOI_coverage_pct:

              commonCoverage,

            valid_area_pct_common_support:

              stats.get('valid_area_pct'),

            final_qa_valid:

              ee.Number(

                ee.Algorithms.If(

                  finalOK,

                  1,

                  0

                )

              ),

            mean_mm:

              ee.Algorithms.If(

                finalOK,

                stats.get('mean_mm'),

                null

              ),

            final_qa:

              ee.Algorithms.If(

                finalOK,

                'PASS',

                'FAIL'

              ),

            spatial_reference:

              'Fixed common valid CHIRPS pixels',

            note:

              'Independent six-day CHIRPS climatology'

          });

      })

  ).sort('year');


  // ========================================================================
  // 05. FINAL CHIRPS BASELINE SUMMARY
  // ========================================================================

  var valid = table.filter(

    ee.Filter.eq(

      'final_qa_valid',

      1

    )

  );

  var validYears = valid.size();

  var baselineOK = validYears.gte(

    CONFIG.MIN_BASELINE_YEARS

  );

  var baselineMean = ee.Algorithms.If(

    baselineOK,

    valid.aggregate_mean('mean_mm'),

    null

  );


  print(

    'CHIRPS historical rainfall — December 15–20',

    table

  );

  print(

    'CHIRPS valid historical years',

    validYears

  );

  print(

    'CHIRPS mean six-day rainfall (mm)',

    baselineMean

  );

  print(

    'CHIRPS baseline status',

    ee.Algorithms.If(

      baselineOK,

      'PASS',

      'INSUFFICIENT_VALID_YEARS'

    )

  );


  // ========================================================================
  // 06. HISTORICAL CHIRPS CHART
  // ========================================================================

  print(

    ui.Chart.feature.byFeature(

      valid,

      'year',

      ['mean_mm']

    )

    .setChartType('ColumnChart')

    .setOptions({

      title:

        'CHIRPS historical rainfall — December 15–20',

      hAxis: {

        title: 'Year',

        format: '####'

      },

      vAxis: {

        title: 'Mean rainfall (mm)'

      },

      colors: ['#168578'],

      legend: {

        position: 'none'

      }

    })

  );


  // ========================================================================
  // 07. SPATIAL COVERAGE VISUALIZATION
  // ========================================================================

  Map.addLayer(

    commonMask.clip(AOI),

    {

      palette: ['00AA55']

    },

    'CHIRPS common valid spatial coverage',

    true

  );

  var excludedMask = commonMask

    .unmask(0)

    .eq(0)

    .selfMask()

    .clip(AOI);

  Map.addLayer(

    excludedMask,

    {

      palette: ['FF0000']

    },

    'CHIRPS excluded pixels',

    true

  );


  // ========================================================================
  // 08. EXPORT HISTORICAL RESULTS
  // ========================================================================

  exportTable(

    table,

    'DFW_CHIRPS_2001_2025_COMMON_COVERAGE'

  );

  print('========================================');

  print('CHIRPS ANALYSIS COMPLETE');

  print('========================================');

}

// ============================================================================
// 29. EXECUTION MODE CONTROLLER
// ============================================================================

// QA mode evaluates metadata only.
// Heavy analysis starts only when requested.

inventory.evaluate(function(result, error) {

  if (error || !result) {

    print(

      'STOP | Metadata request failed',

      error

    );

    return;

  }


  var pre = auditTimes(

    result.pre_times || [],

    PRE_START,

    EVENT_START

  );


  var event = auditTimes(

    result.event_times || [],

    EVENT_START,

    EVENT_END

  );


  print('========================================');

  print('PHASE 02A — DATA QUALITY ASSESSMENT');

  print('========================================');


  print(

    '02A | Pre-event timestamp QA',

    pre

  );


  print(

    '02A | Event timestamp QA',

    event

  );


  print(

    '02A | Pre-event GPM product status',

    result.pre_product_status

  );


  print(

    '02A | Event GPM product status',

    result.event_product_status

  );


  print(

    'SAR candidate IDs',

    result.sar_ids

  );


  print(

    'SAR exact acquisition starts EAT',

    (result.sar_times || []).map(timeText)

  );


  print(

    'Current requested event interval may not be fully available.'

  );


  // ========================================================================
  // MODE 01 — DATA QUALITY ASSESSMENT
  // ========================================================================

  if (CONFIG.MODE === 'QA') {

    print('========================================');

    print('QA MODE COMPLETE');

    print('Inspect timestamp audits and SAR acquisition.');

    print('========================================');

    return;

  }


  // ========================================================================
  // MODE 04 — SUPPLEMENTARY CHIRPS BASELINE
  // ========================================================================

  if (CONFIG.MODE === 'CHIRPS') {

    chirpsAnalysis();

    return;

  }


  // ========================================================================
  // EXECUTION MODE VALIDATION
  // ========================================================================

  if (

    CONFIG.MODE !== 'EVENT' &&

    CONFIG.MODE !== 'BASELINE'

  ) {

    print('STOP | Unknown execution mode.');

    return;

  }


  if (

    event.off_grid_images ||

    event.duplicated_slots

  ) {

    print(

      'STOP | Unexpected or duplicate timestamps.'

    );

    return;

  }


 // ============================================================
// APPROVED ANALYSIS WINDOW — 102 HOURS
// ============================================================

var APPROVED_HOURS = 102;

var APPROVED_INTERVALS = APPROVED_HOURS * 2;

if (
  event.contiguous_prefix_slots < APPROVED_INTERVALS
) {

  print(
    'STOP | Approved analysis window is incomplete.'
  );

  return;

}

var n = APPROVED_INTERVALS;

  if (!n) {

    print(

      'STOP | No contiguous event observations from Dec 15 00:00 EAT.'

    );

    return;

  }


  var end = EVENT_START + n * STEP;


  print(

    'Usable contiguous event window',

    labelWindow(EVENT_START, end)

  );


  print(

    'Excluded remaining requested intervals',

    event.expected_slots - n

  );


  var grid = nativeGrid(

    GPM,

    '2001-01-01'

  );


  var areaTotal = areaReference(grid);


  print(

    'GPM native grid',

    grid

  );


  print(

    'Native rainfall pixel size approximately 11.1 km.'

  );


  // ========================================================================
  // MODE 02 — EVENT RAINFALL ANALYSIS
  // ========================================================================

  if (CONFIG.MODE === 'EVENT') {

    eventAnalysis(

      n,

      end,

      result.sar_times || [],

      grid,

      areaTotal

    );

  } else {

    // ======================================================================
    // MODE 03 — HISTORICAL BASELINE ANALYSIS
    // ======================================================================

    baselineAnalysis(

      n,

      end,

      grid,

      areaTotal

    );

  }


  print('========================================');

  print('PHASE 02 — ANALYSIS SUBMITTED');

  print('Inspect console QA, charts and map layers.');

  print('========================================');


  if (CONFIG.EXPORT_PRODUCTS) {

    print(

      'Review Tasks tab and run export tasks manually.'

    );

  }

});


// ============================================================================
// END OF SCRIPT
// ============================================================================

// ==========================================================
// RUFIJI DELTA MANGROVE DYNAMICS
// PHASE 02A + 02B
// SPATIOTEMPORAL DATA CUBE DEVELOPMENT
// STANDALONE VERSION 02
// STUDY PERIOD: 1984–2023
// SPATIAL RESOLUTION: 30 M
// ==========================================================


// ==========================================================
// 01. USER SETTINGS
// ==========================================================

var START_YEAR = 1984;
var END_YEAR = 2023;
var GAP = 1994;

var CRS = 'EPSG:32737';

var GRID = [
  30, 0, 0,
  0, -30, 0
];

var FOLDER = 'RUFIJI_MANGROVE_DYNAMICS';

var NODATA = -9999;

var RUN_CHART = true;


// ==========================================================
// 02. DEFINE ANNUAL YEARS AND BAND NAMES
// ==========================================================

var stackYears = ee.List.sequence(
  START_YEAR,
  END_YEAR
);

var annualBandNames = stackYears.map(function(y) {

  return ee.String('FCC_')
    .cat(ee.Number(y).format('%d'));

});


// ==========================================================
// 03. ADOPTED STUDY AREA
// ==========================================================

var W = 39.05;
var E = 39.49;
var S = -8.320237;
var N = -7.606574;

var aoi = ee.Geometry.Rectangle(
  [W, S, E, N],
  null,
  false
);

var ll = ee.Image.pixelLonLat();

var x = ll.select('longitude');

var yLat = ll.select('latitude');

var windowMask = x.gte(W)
  .and(x.lte(E))
  .and(yLat.gte(S))
  .and(yLat.lte(N));

Map.setOptions('SATELLITE');

Map.centerObject(aoi, 10);


// ==========================================================
// 04. LOAD CGMD-AFCC30 DATASET
// ==========================================================

var source = ee.ImageCollection(
  'projects/mangrovedatahub2/assets/CGMD-AFCC30'
)
.filterBounds(aoi)
.filter(ee.Filter.eq('tile_id', 'EasternAfrica'))
.filter(ee.Filter.gte('year', START_YEAR))
.filter(ee.Filter.lte('year', END_YEAR))
.select('FCC')
.sort('year');


// ==========================================================
// 05. TEMPORAL ORDER VERIFICATION
// ==========================================================

var yearsFound = source
  .aggregate_array('year')
  .getInfo();

var expected = [];

for (var yr = 1984; yr <= 2023; yr++) {

  expected.push(yr);

}

print(
  '02A.1 | Available years',
  yearsFound
);

if (
  JSON.stringify(yearsFound) !==
  JSON.stringify(expected) ||
  START_YEAR !== 1984 ||
  END_YEAR !== 2023 ||
  GAP !== 1994
) {

  throw new Error(
    'Expected one EasternAfrica image per year ' +
    'from 1984 to 2023. Check source before export.'
  );

}

print(
  '02A.2 | Temporal order QA',
  'PASS'
);


// ==========================================================
// 06. VALID FCC COLLECTION
// ==========================================================

// Preserve original valid zero values.
// Preserve masked FCC observations as NoData.

var validCollection = source.map(function(im) {

  return im
    .updateMask(
      im.gte(0).and(im.lte(100))
    )
    .updateMask(windowMask);

}).sort('year');


// Collection excluding the 1994 anomaly.

var no94 = validCollection.filter(
  ee.Filter.neq('year', GAP)
);


// ==========================================================
// 07. VALID OBSERVATION COUNT FUNCTION
// ==========================================================

function countYears(col) {

  return col.count()
    .unmask(0, false)
    .rename('n');

}


// ==========================================================
// 08. DECADAL OBSERVATION FUNCTION
// ==========================================================

function decade(start) {

  return countYears(

    validCollection
      .filter(
        ee.Filter.gte('year', start)
      )
      .filter(
        ee.Filter.lte('year', start + 9)
      )

  );

}


// ==========================================================
// 09. RECREATE VALIDATED ANALYTICAL MASKS
// ==========================================================

var n = countYears(validCollection);

var n39 = countYears(no94);


// At least 5 valid observations per decade.

var balanced = decade(1984).gte(5)
  .and(decade(1994).gte(5))
  .and(decade(2004).gte(5))
  .and(decade(2014).gte(5));


// M01 — HISTORICAL FCC FOOTPRINT

var M01 = n.gte(1)
  .and(windowMask);


// M02 — TREND ELIGIBILITY

var M02 = n.gte(30)
  .and(balanced)
  .and(windowMask);


// M03 — COMPLETE 40 YEARS

var M03 = n.eq(40)
  .and(windowMask);


// M04 — COMPLETE EXCLUDING 1994

var M04 = n39.eq(39)
  .and(windowMask);


// ==========================================================
// 10. CREATE ANALYTICAL MASK STACK
// ==========================================================

var masks = ee.Image.cat([

  M01,

  M02,

  M03,

  M04,

  n,

  n39,

  M04.and(M03.not()),

  M01.and(M02.not()),

  n.gte(30).and(balanced.not())

])

.rename([

  'M01_historical',

  'M02_trend',

  'M03_complete',

  'M04_complete_no1994',

  'valid_years',

  'valid_without_1994',

  'missing_only_1994',

  'insufficient',

  'poor_balance'

])

.updateMask(windowMask)

.toInt16();


// ==========================================================
// 11. CREATE 40-BAND ANNUAL FCC STACK
// ==========================================================

var stack = validCollection
  .toBands()
  .rename(annualBandNames)
  .toInt16();

print(
  '02A.3 | FCC bands (40)',
  stack.bandNames()
);

print(
  '02A.4 | Analytical mask bands (9)',
  masks.bandNames()
);


// ==========================================================
// 12. REGIONAL REDUCTION FUNCTION
// ==========================================================

function regional(image, reducer) {

  return image.reduceRegion({

    reducer: reducer,

    geometry: aoi,

    crs: CRS,

    crsTransform: GRID,

    maxPixels: 1e10,

    tileScale: 4

  });

}


// ==========================================================
// 13. OBSERVATION COUNT VALIDATION
// ==========================================================

var ha = ee.Image.pixelArea()
  .divide(10000);

var mismatch = stack
  .reduce(ee.Reducer.count())
  .unmask(0, false)
  .neq(n);


// ==========================================================
// 14. FCC RANGE VALIDATION
// ==========================================================

var invalid = source.map(function(im) {

  return im.lt(0)
    .or(im.gt(100));

})
.max()
.unmask(0, false)
.and(windowMask);


// ==========================================================
// 15. MASK CONSISTENCY VALIDATION
// ==========================================================

var nesting = M03.and(M04.not())

  .or(
    M04.and(M02.not())
  )

  .or(
    M02.and(M01.not())
  );


// ==========================================================
// 16. COMBINED QUALITY ASSESSMENT
// ==========================================================

var qaImage = ee.Image.cat([

  M01.multiply(ha),

  M02.multiply(ha),

  M03.multiply(ha),

  M04.multiply(ha),

  mismatch,

  invalid,

  nesting,

  M04

])

.rename([

  'M01',

  'M02',

  'M03',

  'M04',

  'count_errors',

  'range_errors',

  'mask_errors',

  'fixed_pixels'

]);

var qa = regional(

  qaImage,

  ee.Reducer.sum().unweighted()

);


// ==========================================================
// 17. REFERENCE VALUES FROM PHASE 01D
// ==========================================================

var refs = [

  45792.64755284,

  40068.11311074,

  20410.99172998,

  37983.27220409

];

var ids = [
  'M01',
  'M02',
  'M03',
  'M04'
];

var ok = stack.bandNames()
  .size()
  .eq(40)

  .and(
    masks.bandNames().size().eq(9)
  );

var maskRows = [];

ids.forEach(function(id, i) {

  var area = ee.Number(
    qa.get(id)
  );

  ok = ok.and(

    area.subtract(refs[i])
      .abs()
      .lt(0.01)

  );

  maskRows.push(

    ee.Feature(null, {

      mask: id,

      area_ha: area,

      coverage_pct: area
        .divide(
          ee.Number(qa.get('M01')).max(1)
        )
        .multiply(100)

    })

  );

});


// ==========================================================
// 18. OVERALL DATA CUBE QA
// ==========================================================

[
  'count_errors',
  'range_errors',
  'mask_errors'
].forEach(function(key) {

  ok = ok.and(
    ee.Number(qa.get(key)).eq(0)
  );

});

print(

  '02A.5 | Data Cube Quality Assessment',

  qa.set(

    'QA',

    ee.Algorithms.If(
      ok,
      'PASS',
      'REVIEW'
    )

  )

);


// ==========================================================
// PHASE 02B
// TEMPORAL DESCRIPTIVE STATISTICS
// ==========================================================


// ==========================================================
// 19. APPLY PRIMARY ANALYTICAL MASK
// ==========================================================

var trend = stack.updateMask(M02);


// ==========================================================
// 20. MINIMUM AND MAXIMUM FCC
// ==========================================================

var lo = trend.reduce(
  ee.Reducer.min()
);

var hi = trend.reduce(
  ee.Reducer.max()
);


// ==========================================================
// 21. TEMPORAL STATISTICS STACK
// ==========================================================

var summary = ee.Image.cat([

  trend.reduce(
    ee.Reducer.mean()
  ),

  trend.reduce(
    ee.Reducer.median()
  ),

  lo,

  hi,

  trend.reduce(
    ee.Reducer.stdDev()
  ),

  hi.subtract(lo)

])

.rename([

  'mean_pct',

  'median_pct',

  'min_pct',

  'max_pct',

  'sd_pp',

  'range_pp'

])

.toFloat();

print(

  '02B | Temporal statistics bands',

  summary.bandNames()

);


// ==========================================================
// 22. FCC VISUALIZATION PARAMETERS
// ==========================================================

var green = {

  min: 0,

  max: 100,

  palette: [

    'FFFFE5',

    'F7FCB9',

    'D9F0A3',

    'ADDD8E',

    '78C679',

    '41AB5D',

    '238443',

    '006837',

    '004529'

  ]

};

var spread = {

  min: 0,

  max: 30,

  palette: [

    'FFFFCC',

    'FFEDA0',

    'FED976',

    'FEB24C',

    'FD8D3C',

    'FC4E2A',

    'E31A1C',

    'BD0026',

    '800026'

  ]

};


// ==========================================================
// 23. MEAN FCC MAP
// ==========================================================

Map.addLayer(

  summary.select('mean_pct').clip(aoi),

  green,

  '01 | Mean FCC 1984–2023',

  true

);


// ==========================================================
// 24. MEDIAN FCC MAP
// ==========================================================

Map.addLayer(

  summary.select('median_pct').clip(aoi),

  green,

  '02 | Median FCC 1984–2023',

  false

);


// ==========================================================
// 25. MINIMUM FCC MAP
// ==========================================================

Map.addLayer(

  summary.select('min_pct').clip(aoi),

  green,

  '03 | Minimum FCC',

  false

);


// ==========================================================
// 26. MAXIMUM FCC MAP
// ==========================================================

Map.addLayer(

  summary.select('max_pct').clip(aoi),

  green,

  '04 | Maximum FCC',

  false

);


// ==========================================================
// 27. STANDARD DEVIATION MAP
// ==========================================================

Map.addLayer(

  summary.select('sd_pp').clip(aoi),

  spread,

  '05 | FCC Standard Deviation',

  false

);


// ==========================================================
// 28. TEMPORAL RANGE MAP
// ==========================================================

Map.addLayer(

  summary.select('range_pp').clip(aoi),

  {

    min: 0,

    max: 100,

    palette: spread.palette

  },

  '06 | FCC Temporal Range',

  false

);


// ==========================================================
// 29. ANNUAL FCC PREVIEW
// ==========================================================

var previewYears = [

  1984,

  1990,

  1993,

  1994,

  1995,

  2000,

  2010,

  2020,

  2023

];

previewYears.forEach(function(year) {

  Map.addLayer(

    stack.select('FCC_' + year).clip(aoi),

    green,

    'Annual FCC | ' + year,

    false

  );

});


// ==========================================================
// 30. ANALYTICAL MASK PREVIEW
// ==========================================================

Map.addLayer(

  M01.selfMask().clip(aoi),

  {palette: ['00E676']},

  'M01 | Historical Footprint',

  false

);

Map.addLayer(

  M02.selfMask().clip(aoi),

  {palette: ['00BFA5']},

  'M02 | Trend Eligible',

  false

);

Map.addLayer(

  M03.selfMask().clip(aoi),

  {palette: ['1565C0']},

  'M03 | Complete 40 Years',

  false

);

Map.addLayer(

  M04.selfMask().clip(aoi),

  {palette: ['E040FB']},

  'M04 | Complete Excluding 1994',

  false

);


// ==========================================================
// 31. FIXED-FOOTPRINT ANNUAL TIME SERIES
// ==========================================================

// Use identical pixels across 39 years.
// Preserve 1994 in the original 40-band FCC stack.

var fixedNames = annualBandNames.remove(
  'FCC_1994'
);

var fixed = stack.select(fixedNames)
  .updateMask(M04);


// ==========================================================
// 32. COMBINED ANNUAL REDUCER
// ==========================================================

var reducer = ee.Reducer.count().combine({

  reducer2: ee.Reducer.mean().unweighted(),

  sharedInputs: true

});

var stats = regional(

  fixed,

  reducer

).combine({

  'FCC_1994_count': '',

  'FCC_1994_mean': ''

}, false);


// ==========================================================
// 33. ANNUAL STATISTICS TABLE
// ==========================================================

var annual = ee.FeatureCollection(

  stackYears.map(function(year) {

    year = ee.Number(year);

    var name = ee.String('FCC_')
      .cat(year.format('%d'));

    return ee.Feature(null, {

      year: year,

      band_number: year
        .subtract(START_YEAR)
        .add(1),

      band_name: name,

      valid_pixels: stats.get(
        name.cat('_count')
      ),

      mean_FCC_pct: stats.get(
        name.cat('_mean')
      ),

      status: ee.Algorithms.If(

        year.eq(GAP),

        'EXCLUDED_FROM_FIXED_SERIES',

        'USED'

      )

    });

  })

).sort('year');


// ==========================================================
// 34. ANNUAL TIME SERIES QA AND CHART
// ==========================================================

if (RUN_CHART) {

  annual.evaluate(function(result, err) {

    if (err) {

      print(
        '02B | Annual computation error',
        err
      );

      print(
        'Use the annual CSV export if needed.'
      );

      return;

    }

    var rows = result.features.map(function(f) {

      return f.properties;

    });

    var used = rows.filter(function(r) {

      return r.status === 'USED';

    });

    var pass = used.length === 39 &&

      used.every(function(r) {

        return r.valid_pixels > 0 &&

          r.valid_pixels === used[0].valid_pixels &&

          typeof r.mean_FCC_pct === 'number' &&

          r.mean_FCC_pct >= 0 &&

          r.mean_FCC_pct <= 100;

      });

    print(

      '02B.1 | Fixed footprint QA',

      pass ? 'PASS' : 'REVIEW'

    );

    print(

      '02B.2 | Number of years used',

      used.length

    );

    if (used.length === 0) {

      print('No valid annual records.');

      return;

    }

    print(

      '02B.3 | Fixed pixel count',

      used[0].valid_pixels

    );

    print(

      '02B.4 | Annual FCC statistics',

      rows

    );


    // ======================================================
    // 35. ANNUAL MEAN FCC SUMMARY
    // ======================================================

    var values = used.map(function(r) {

      return r.mean_FCC_pct;

    });

    var minimumMean = Math.min.apply(
      null,
      values
    );

    var maximumMean = Math.max.apply(
      null,
      values
    );

    var overallMean = values.reduce(

      function(sum, value) {

        return sum + value;

      }, 0

    ) / values.length;

    print(

      '02B.5 | Minimum annual mean FCC (%)',

      minimumMean

    );

    print(

      '02B.6 | Maximum annual mean FCC (%)',

      maximumMean

    );

    print(

      '02B.7 | Overall fixed-footprint mean FCC (%)',

      overallMean

    );

    print(

      '02B.8 | Year with minimum mean FCC',

      used.filter(function(r) {

        return r.mean_FCC_pct === minimumMean;

      })

    );

    print(

      '02B.9 | Year with maximum mean FCC',

      used.filter(function(r) {

        return r.mean_FCC_pct === maximumMean;

      })

    );


    // ======================================================
    // 36. FIRST AND LAST YEAR COMPARISON
    // ======================================================

    var firstValue = used[0].mean_FCC_pct;

    var lastValue = used[
      used.length - 1
    ].mean_FCC_pct;

    var netChange = lastValue - firstValue;

    print(

      '02B.10 | Mean FCC 1984 (%)',

      firstValue

    );

    print(

      '02B.11 | Mean FCC 2023 (%)',

      lastValue

    );

    print(

      '02B.12 | Net FCC change (percentage points)',

      netChange

    );


    // ======================================================
    // 37. ANNUAL TIME SERIES CHART
    // ======================================================

    var data = [
      ['Year', 'Mean FCC (%)']
    ];

    rows.forEach(function(r) {

      data.push([

        r.year,

        r.year === GAP ?
          null :
          r.mean_FCC_pct

      ]);

    });

    var annualChart = ui.Chart(data)

      .setChartType('LineChart')

      .setOptions({

        title:
          'Rufiji Delta | Annual Mean Mangrove Canopy Cover (1984–2023)',

        interpolateNulls: false,

        pointSize: 4,

        lineWidth: 2.5,

        colors: ['#00796B'],

        backgroundColor: '#FFFFFF',

        hAxis: {

          title: 'Year',

          format: '####',

          gridlines: {
            count: 10
          }

        },

        vAxis: {

          title: 'Mean Fractional Canopy Cover (%)'

        },

        legend: {

          position: 'none'

        },

        chartArea: {

          left: 90,

          right: 30,

          top: 65,

          bottom: 70

        }

      });

    print(

      '02B.13 | Annual mean FCC time series',

      annualChart

    );

  });

}


// ==========================================================
// 38. RASTER EXPORT FUNCTION
// ==========================================================

function raster(image, name) {

  Export.image.toDrive({

    image: image.unmask(NODATA, false),

    description: name,

    fileNamePrefix: name,

    folder: FOLDER,

    region: aoi,

    crs: CRS,

    crsTransform: GRID,

    maxPixels: 1e10,

    fileFormat: 'GeoTIFF',

    formatOptions: {

      cloudOptimized: true,

      noData: NODATA

    }

  });

}


// ==========================================================
// 39. CSV EXPORT FUNCTION
// ==========================================================

function csv(table, name, fields) {

  Export.table.toDrive({

    collection: table,

    description: name,

    fileNamePrefix: name,

    folder: FOLDER,

    fileFormat: 'CSV',

    selectors: fields

  });

}


// ==========================================================
// 40. EXPORT ANNUAL FCC DATA CUBE
// ==========================================================

raster(

  stack,

  'Rufiji_FCC_Annual_1984_2023_30m'

);


// ==========================================================
// 41. EXPORT ANALYTICAL MASKS
// ==========================================================

raster(

  masks,

  'Rufiji_Analytical_Masks_1984_2023_30m'

);


// ==========================================================
// 42. EXPORT TEMPORAL STATISTICS
// ==========================================================

raster(

  summary,

  'Rufiji_M02_Temporal_Statistics_30m'

);


// ==========================================================
// 43. EXPORT MASK AREA STATISTICS
// ==========================================================

csv(

  ee.FeatureCollection(maskRows),

  'Rufiji_Analytical_Mask_Statistics',

  [

    'mask',

    'area_ha',

    'coverage_pct'

  ]

);


// ==========================================================
// 44. EXPORT ANNUAL FCC AND BAND REFERENCE
// ==========================================================

csv(

  annual,

  'Rufiji_M04_Annual_FCC_and_Band_Reference',

  [

    'band_number',

    'band_name',

    'year',

    'valid_pixels',

    'mean_FCC_pct',

    'status'

  ]

);


// ==========================================================
// END OF PHASE 02A AND 02B
// RUFIJI DELTA MANGROVE DYNAMICS
// ==========================================================


// ============================================================================
// DAR FLOODWATCH | PHASE 04 | VERSION 01
// MULTI-SENSOR & MULTI-TEMPORAL FLOOD DETECTION
// RESOURCE OPTIMIZED EDITION
// ============================================================================


// ============================================================================
// 01. PROJECT CONFIGURATION
// ============================================================================

var CONFIG = {

  MODE: 'SAR',                     // SAR | OPTICAL | COVERAGE

  EXPORT_PRODUCTS: false,

  FOLDER: 'DAR_FLOODWATCH_PHASE_04',

  CRS: 'EPSG:32737',

  QA_SCALE: 30,

  SAR_SCALE: 10,

  OPT_SCALE: 20,

  VV_DARK: -15,

  VH_DARK: -20,

  VV_DROP: 3,

  VH_DROP: 2,

  SLOPE_MAX: 5,

  JRC_FREQ: 90,

  CLOUD_BUFFER_M: 40,

  MNDWI_WATER: 0.15,

  MNDWI_INCREASE: 0.20

};


// ============================================================================
// 02. STUDY AREA & ANALYSIS GRIDS
// ============================================================================

var AOI = ee.FeatureCollection(table).geometry();

var buffered = AOI.buffer(100);

var TZ = 'Africa/Dar_es_Salaam';

var t0 = ee.Date(

  '2026-12-01T00:00:00',

  TZ

);

function eat(s) {

  return ee.Date(

    s + 'T00:00:00',

    TZ

  );

}

function grid(scale) {

  return ee.Projection(CONFIG.CRS)

    .atScale(scale);

}

var sarGrid = grid(CONFIG.SAR_SCALE);

var optGrid = grid(CONFIG.OPT_SCALE);


// ============================================================================
// 03. VERIFIED SENTINEL-1 ACQUISITIONS
// ============================================================================

var PREFIX = 'COPERNICUS/S1_GRD/';


// Primary reference — December 03

var PRE = ee.Image(

  PREFIX +

  'S1C_IW_GRDH_1SDV_20261203T030439_20261203T030504_010604_015350_A611'

);


// Alternative reference — November 21

var ALT = ee.Image(

  PREFIX +

  'S1C_IW_GRDH_1SDV_20261121T030440_20261121T030505_010429_014D82_9AD4'

);


// Event observation — December 15

var EVENT = ee.Image(

  PREFIX +

  'S1C_IW_GRDH_1SDV_20261215T030438_20261215T030503_010779_01593E_F13B'

);


// ============================================================================
// 04. MAP CONFIGURATION
// ============================================================================

Map.setOptions('SATELLITE');

Map.centerObject(AOI, 10);

Map.addLayer(

  ee.FeatureCollection(table).style({

    color: '00FFFF',

    fillColor: '00000000',

    width: 2

  }),

  {},

  'Dar es Salaam AOI'

);

print('========================================');

print('DAR FLOODWATCH — PHASE 04');

print('========================================');

print('Project configuration', CONFIG);


var classVis = {

  min: 0,

  max: 4,

  palette: [

    '777777',  // 0: No observation

    'D9E6D9',  // 1: No detected evidence

    '006BCC',  // 2: Potential candidate

    'E6A230',  // 3: Uncertain

    '233B75'   // 4: Reference water-like

  ]

};


// ============================================================================
// 05. VALID PIXEL FUNCTION
// ============================================================================

function valid(img) {

  return ee.Image(img)

    .mask()

    .reduce(ee.Reducer.min())

    .gt(0)

    .unmask(0, false)

    .toByte();

}


// ============================================================================
// 06. AREA CALCULATION FUNCTIONS
// ============================================================================

function areaSums(img, scale) {

  return img

    .unmask(0, false)

    .multiply(ee.Image.pixelArea())

    .reduceRegion({

      reducer: ee.Reducer.sum(),

      geometry: AOI,

      crs: CONFIG.CRS,

      scale: scale,

      maxPixels: 1e8,

      tileScale: 4

    });

}


function areaKm2(mask, scale) {

  return ee.Number(

    areaSums(

      ee.Image(mask).rename('area'),

      scale

    ).get('area')

  ).divide(1e6);

}


// ============================================================================
// 07. CLASS AREA SUMMARY
// ============================================================================

function classSummary(classes, scale, labels) {

  var bands = ee.Image.cat(

    [0, 1, 2, 3, 4].map(function(i) {

      return classes.eq(i)

        .rename('class_' + i);

    })

  );

  var areas = areaSums(bands, scale);

  return ee.FeatureCollection(

    [0, 1, 2, 3, 4].map(function(i) {

      return ee.Feature(null, {

        class_code: i,

        class_label: labels[i],

        area_km2:

          ee.Number(

            areas.get('class_' + i)

          ).divide(1e6),

        area_grid_m: scale

      });

    })

  );

}


// ============================================================================
// 08. EXPORT FUNCTIONS
// ============================================================================

function exportImage(img, name, g) {

  if (!CONFIG.EXPORT_PRODUCTS) return;

  var info = g.getInfo();

  Export.image.toDrive({

    image: img.clip(AOI)

      .toFloat()

      .unmask(-9999, false),

    description: name,

    folder: CONFIG.FOLDER,

    fileNamePrefix: name,

    region: AOI,

    crs: info.crs,

    crsTransform: info.transform,

    maxPixels: 1e9,

    fileFormat: 'GeoTIFF',

    formatOptions: {

      cloudOptimized: true,

      noData: -9999

    }

  });

}


function exportTable(fc, name) {

  if (!CONFIG.EXPORT_PRODUCTS) return;

  Export.table.toDrive({

    collection: fc,

    description: name,

    folder: CONFIG.FOLDER,

    fileNamePrefix: name,

    fileFormat: 'CSV'

  });

}


// ============================================================================
// 09. SAR ALIGNMENT AND COMMON SUPPORT
// ============================================================================

function sarAligned(im) {

  return im.select(['VV', 'VH'])

    .clip(buffered)

    .reproject(sarGrid);

}


function sarSupport() {

  return valid(sarAligned(PRE))

    .and(valid(sarAligned(EVENT)))

    .rename('sar_observed')

    .clip(AOI);

}


// ============================================================================
// 10. HISTORICAL WATER REFERENCE
// ============================================================================

var jrc = ee.Image(

  'JRC/GSW1_4/GlobalSurfaceWater'

).select('occurrence');


// Historical water occurrence is a caution flag,
// not proof of water in December 2026.

var historic = jrc

  .unmask(0, false)

  .gte(CONFIG.JRC_FREQ)

  .rename('historical_water_flag')

  .clip(AOI);


// ============================================================================
// 04A. SENTINEL-1 SAR ANALYSIS
// ============================================================================

function sarAnalysis() {

  var p = sarAligned(PRE);

  var e = sarAligned(EVENT);

  var a = sarAligned(ALT);


  // Common support for the primary pair

  var c2 = valid(p)

    .and(valid(e))

    .rename('common_primary');


  // Common support across all three dates

  var c3 = c2

    .and(valid(a))

    .rename('common_three');


  // ========================================================================
  // 11. MEDIAN FILTERING
  // ========================================================================

  function med(im, support) {

    return im

      .updateMask(support)

      .focalMedian({

        radius: 1,

        kernelType: 'square',

        units: 'pixels'

      })

      .updateMask(support)

      .reproject(sarGrid);

  }


  var pm = med(p, c2);

  var em = med(e, c2);


  // Identical support for reference sensitivity

  var p3 = med(p, c3);

  var e3 = med(e, c3);

  var a3 = med(a, c3);


  // ========================================================================
  // 12. DARK BACKSCATTER IDENTIFICATION
  // ========================================================================

  function dark(im) {

    return im.select('VV')

      .lte(CONFIG.VV_DARK)

      .and(

        im.select('VH')

          .lte(CONFIG.VH_DARK)

      );

  }


  function bothDrop(change, vv, vh) {

    return change.select('VV')

      .lte(-vv)

      .and(

        change.select('VH')

          .lte(-vh)

      );

  }


  // Candidate requires dark event backscatter,
  // negative changes in VV and VH,
  // and a reference that was not already dark.

  function candidate(ref, after, vv, vh) {

    return dark(after)

      .and(

        bothDrop(

          after.subtract(ref),

          vv,

          vh

        )

      )

      .and(dark(ref).not());

  }


  // ========================================================================
  // 13. BACKSCATTER CHANGE PRODUCTS
  // ========================================================================

  var rawDiff = e.subtract(p);

  var smoothDiff = em.subtract(pm);

  var altDiff = e3.subtract(a3);


  // Pre-event to pre-event change assessment.

  var prePre = p3.subtract(a3);


  print(

    '04A | Pre-reference-to-reference change percentiles (dB, 30m QA)',

    prePre.reduceRegion({

      reducer: ee.Reducer.percentile([

        5, 25, 50, 75, 95

      ]),

      geometry: AOI,

      crs: CONFIG.CRS,

      scale: CONFIG.QA_SCALE,

      tileScale: 4,

      maxPixels: 1e8

    })

  );


  print(

    '04A | Event-minus-primary change percentiles (dB, 30m QA)',

    smoothDiff.reduceRegion({

      reducer: ee.Reducer.percentile([

        5, 25, 50, 75, 95

      ]),

      geometry: AOI,

      crs: CONFIG.CRS,

      scale: CONFIG.QA_SCALE,

      tileScale: 4,

      maxPixels: 1e8

    })

  );


  print(

    '04A | Three-date comparable support (km2)',

    areaKm2(c3, CONFIG.QA_SCALE)

  );


  // ========================================================================
  // 04B. THRESHOLD & REFERENCE SENSITIVITY
  // ========================================================================

  var sensitivity = ee.FeatureCollection(

    [

      [2, 1.5],

      [3, 2],

      [4, 3]

    ].map(function(t, i) {


      var raw = candidate(

        p,

        e,

        t[0],

        t[1]

      ).updateMask(c2);


      var filt = candidate(

        pm,

        em,

        t[0],

        t[1]

      );


      var primary3 = candidate(

        p3,

        e3,

        t[0],

        t[1]

      );


      var alternative3 = candidate(

        a3,

        e3,

        t[0],

        t[1]

      );


      var both = primary3

        .and(alternative3);


      var either = primary3

        .or(alternative3);


      var bands = ee.Image.cat([

        raw.rename('raw_primary'),

        filt.rename('median_primary'),

        primary3.rename('median_primary_common3'),

        alternative3.rename('median_alternative_common3'),

        both.rename('both_references'),

        either.rename('either_reference')

      ]);


      var areas = areaSums(

        bands,

        CONFIG.QA_SCALE

      );


      return ee.Feature(null, {

        scenario: i + 1,

        VV_drop_dB: t[0],

        VH_drop_dB: t[1],

        raw_primary_km2:

          ee.Number(

            areas.get('raw_primary')

          ).divide(1e6),

        median_primary_km2:

          ee.Number(

            areas.get('median_primary')

          ).divide(1e6),

        primary_common3_km2:

          ee.Number(

            areas.get('median_primary_common3')

          ).divide(1e6),

        alternative_common3_km2:

          ee.Number(

            areas.get('median_alternative_common3')

          ).divide(1e6),

        both_references_km2:

          ee.Number(

            areas.get('both_references')

          ).divide(1e6),

        either_reference_km2:

          ee.Number(

            areas.get('either_reference')

          ).divide(1e6),

        area_grid_m:

          CONFIG.QA_SCALE

      });

    })

  );


  print(

    '04B | Threshold and reference sensitivity (candidate areas, not verified flood)',

    sensitivity

  );


  // ========================================================================
  // 04C. LAND COVER AND TERRAIN CONTEXT
  // ========================================================================

  var lc = ee.ImageCollection(

    'ESA/WorldCover/v200'

  )

    .first()

    .select('Map')

    .clip(AOI);


  var dem = ee.ImageCollection(

    'COPERNICUS/DEM/GLO30'

  )

    .filterBounds(buffered)

    .select('DEM')

    .mosaic()

    .setDefaultProjection(grid(30))

    .clip(buffered);


  var slope = ee.Terrain.slope(

    dem.reproject(grid(30))

  ).rename('slope_deg');


  // WorldCover 2021 built-up flag

  var urban = lc.eq(50)

    .unmask(0, false);


  // Terrain uncertainty flag

  var steep = slope

    .gt(CONFIG.SLOPE_MAX)

    .unmask(0, false);


  // Historical water, wetlands and mangroves

  var coastal = lc.eq(80)

    .or(lc.eq(90))

    .or(lc.eq(95))

    .unmask(0, false);


  var contextValid = valid(lc)

    .and(valid(slope));


  // ========================================================================
  // 04D. MULTI-EVIDENCE SAR CANDIDATE CLASSIFICATION
  // ========================================================================

  var primary = candidate(

    pm,

    em,

    CONFIG.VV_DROP,

    CONFIG.VH_DROP

  );


  var primary3 = candidate(

    p3,

    e3,

    CONFIG.VV_DROP,

    CONFIG.VH_DROP

  );


  var alt3 = candidate(

    a3,

    e3,

    CONFIG.VV_DROP,

    CONFIG.VH_DROP

  );


  var agreement = primary3

    .and(alt3)

    .unmask(0, false);


  var refDark = dark(pm)

    .unmask(0, false);


  var altDark = dark(a3)

    .unmask(0, false);


  var postDark = dark(em)

    .unmask(0, false);


  var oneDrop = smoothDiff

    .select('VV')

    .lte(-CONFIG.VV_DROP)

    .or(

      smoothDiff

        .select('VH')

        .lte(-CONFIG.VH_DROP)

    )

    .unmask(0, false);


  // Urban areas and other ambiguity sources
  // remain uncertain rather than being called dry.

  var cautious = urban

    .or(steep)

    .or(coastal)

    .or(historic)

    .or(refDark)

    .or(altDark)

    .or(contextValid.not());


  var uncertain = primary

    .unmask(0, false)

    .or(alt3.unmask(0, false))

    .or(postDark.and(oneDrop))

    .or(cautious);


  // Stronger candidate evidence requires both
  // SAR references and no specified caution flags.

  var strong = agreement

    .and(c3)

    .and(cautious.not());


  // Reference water-like radar signal.
  // Not a verified contemporary permanent-water map.

  var refWaterLike = refDark

    .and(altDark)

    .and(postDark)

    .and(historic)

    .and(c3);


  // ========================================================================
  // 14. SAR CANDIDATE CLASS MAP
  // ========================================================================

  var cls = ee.Image.constant(1)

    .toByte()

    .clip(AOI)

    .reproject(sarGrid)

    .where(uncertain, 3)

    .where(strong, 2)

    .where(refWaterLike, 4)

    .where(c2.not(), 0)

    .rename('sar_class')

    .clip(AOI);


  var summary = classSummary(

    cls,

    CONFIG.QA_SCALE,

    [

      'No SAR observation',

      'No detected SAR darkening evidence',

      'Dual-reference darkening candidate',

      'Uncertain or context caution',

      'Persistent reference water-like signal'

    ]

  );


  print(

    '04D | Preliminary SAR class areas (km2; QA grid)',

    summary

  );


  print(

    '04D | SAR candidate area is NOT validated flood extent.'

  );


  // ========================================================================
  // 15. SAR MAP VISUALIZATION
  // ========================================================================

  var changeVis = {

    min: -8,

    max: 8,

    palette: [

      '145BC6',

      'FFFFFF',

      'C93030'

    ]

  };


  Map.addLayer(

    smoothDiff.select('VV').clip(AOI),

    changeVis,

    'SAR median VV change',

    false

  );


  Map.addLayer(

    prePre.select('VV').clip(AOI),

    changeVis,

    'Reference-to-reference VV change',

    false

  );


  Map.addLayer(

    agreement.selfMask().clip(AOI),

    {

      palette: ['00A6FF']

    },

    'Dual-reference candidate before context flags',

    false

  );


  Map.addLayer(

    urban.selfMask().clip(AOI),

    {

      palette: ['FF9C00']

    },

    'WorldCover 2021 built-up caution',

    false

  );


  Map.addLayer(

    cls,

    classVis,

    '15 Dec 06:04 | SAR candidate screening',

    true

  );


  // ========================================================================
  // 16. SAR DATA PRODUCTS
  // ========================================================================

  var product = cls

    .addBands(

      c2.rename('sar_observed')

    )

    .addBands(

      c3.rename('three_date_support')

    )

    .addBands(

      agreement.rename('dual_reference_agreement')

    )

    .addBands(

      primary.unmask(0, false)

        .rename('primary_candidate')

    )

    .addBands(

      urban.rename('urban_2021_flag')

    )

    .addBands(

      steep.rename('slope_caution')

    )

    .addBands(historic)

    .addBands(slope)

    .addBands(

      smoothDiff.rename([

        'primary_delta_VV',

        'primary_delta_VH'

      ])

    )

    .addBands(

      altDiff.rename([

        'alt_delta_VV',

        'alt_delta_VH'

      ])

    );


  exportImage(

    product,

    'DFW_20261215_SAR_CANDIDATES',

    sarGrid

  );


  exportTable(

    sensitivity,

    'DFW_20261215_SAR_SENSITIVITY'

  );


  exportTable(

    summary,

    'DFW_20261215_SAR_CLASS_AREA_QA'

  );

}


// ============================================================================
// 04E. SENTINEL-2 OPTICAL WATER CHANGE ANALYSIS
// ============================================================================

var s2 = ee.ImageCollection(

  'COPERNICUS/S2_SR_HARMONIZED'

).filterBounds(AOI);


var s2Pre = s2.filterDate(

  eat('2026-12-01'),

  eat('2026-12-15')

);


var s2Event = s2.filterDate(

  eat('2026-12-20'),

  eat('2026-12-21')

);


// ============================================================================
// 17. OPTICAL IMAGE PREPROCESSING
// ============================================================================

function prepareOptical(im) {

  im = ee.Image(im);


  var refl = im.select([

    'B3',

    'B8',

    'B11'

  ])

    .clip(buffered)

    .reproject(optGrid)

    .toFloat()

    .multiply(0.0001)

    .toFloat();


  var scl = im.select('SCL')

    .clip(buffered)

    .reproject(optGrid);


  // Conservative SCL clear-pixel screening.

  var clear = scl.eq(4)

    .or(scl.eq(5))

    .or(scl.eq(6))

    .and(valid(refl))

    .unmask(0, false)

    .clip(buffered)

    .reproject(optGrid);


  // Additional cloud and invalid-border buffer.

  var screened = clear.focalMin({

    radius: CONFIG.CLOUD_BUFFER_M,

    units: 'meters',

    kernelType: 'circle'

  })

    .and(clear)

    .reproject(optGrid);


  // Retain the source date/time for each pixel.

  var tm = im.date()

    .difference(t0, 'minute')

    .floor();


  var timeBand = ee.Image.constant(tm)

    .rename('source_minute_EAT')

    .toFloat()

    .reproject(optGrid);


  return refl

    .addBands(timeBand)

    .updateMask(screened)

    .copyProperties(im, [

      'system:time_start'

    ]);

}


// ============================================================================
// 18. LATEST CLEAR OPTICAL REFERENCE
// ============================================================================

function opticalProducts() {

  var blank = ee.Image.constant([

    0, 0, 0, 0

  ])

    .rename([

      'B3',

      'B8',

      'B11',

      'source_minute_EAT'

    ])

    .toFloat()

    .updateMask(ee.Image.constant(0))

    .reproject(optGrid);


  function latestClear(col) {

    return col

      .map(prepareOptical)

      .merge(

        ee.ImageCollection.fromImages([

          blank

        ])

      )

      .qualityMosaic('source_minute_EAT')

      .reproject(optGrid);

  }


  var before = latestClear(s2Pre);

  var after = latestClear(s2Event);


  var support = valid(before)

    .and(valid(after))

    .rename('optical_observed')

    .clip(AOI);


  return {

    before: before,

    after: after,

    support: support

  };

}


// ============================================================================
// 19. OPTICAL WATER INDEX ANALYSIS
// ============================================================================

function opticalAnalysis() {

  print(

    '04E | Optical reference tiles',

    s2Pre.aggregate_array('system:index')

  );


  print(

    '04E | December 20 tiles',

    s2Event.aggregate_array('system:index')

  );


  var o = opticalProducts();


  var pre = o.before

    .updateMask(o.support);


  var after = o.after

    .updateMask(o.support);


  // MNDWI = Green - SWIR / Green + SWIR
  // NDWI  = Green - NIR  / Green + NIR

  function indices(im) {

    var g = im.select('B3');

    var n = im.select('B8');

    var s = im.select('B11');


    return g

      .subtract(s)

      .divide(g.add(s).max(1e-6))

      .rename('MNDWI')

      .addBands(

        g.subtract(n)

          .divide(g.add(n).max(1e-6))

          .rename('NDWI')

      );

  }


  var p = indices(pre);

  var e = indices(after);


  var delta = e.select('MNDWI')

    .subtract(p.select('MNDWI'))

    .rename('delta_MNDWI');


  // ========================================================================
  // 20. PRE-EVENT AND LATER WATER SIGNALS
  // ========================================================================

  var beforeWater = p.select('MNDWI')

    .gte(0)

    .and(

      p.select('NDWI').gte(0)

    );


  var afterWater = e.select('MNDWI')

    .gte(0)

    .and(

      e.select('NDWI').gte(0)

    );


  var beforeDry = p.select('MNDWI')

    .lt(0)

    .and(

      p.select('NDWI').lt(0)

    );


  // Potential newly detected surface water.

  var newWater = e.select('MNDWI')

    .gte(CONFIG.MNDWI_WATER)

    .and(

      e.select('NDWI').gte(0)

    )

    .and(beforeDry)

    .and(

      delta.gte(CONFIG.MNDWI_INCREASE)

    );


  var strong = newWater

    .and(historic.not());


  var persistent = beforeWater

    .and(afterWater);


  var waterLike = e.select('MNDWI')

    .gte(0)

    .or(e.select('NDWI').gte(0));


  var uncertain = waterLike

    .or(newWater)

    .and(persistent.not());


  // ========================================================================
  // 21. OPTICAL CANDIDATE WATER CHANGE CLASSIFICATION
  // ========================================================================

  var cls = ee.Image.constant(1)

    .toByte()

    .clip(AOI)

    .reproject(optGrid)

    .where(uncertain, 3)

    .where(strong, 2)

    .where(persistent, 4)

    .where(o.support.not(), 0)

    .rename('optical_class')

    .clip(AOI);


  var summary = classSummary(

    cls,

    CONFIG.OPT_SCALE,

    [

      'No valid paired optical observation',

      'No detected new-water evidence',

      'New surface-water candidate (not confirmed residual flooding)',

      'Uncertain water-like signal',

      'Water-like in reference and December 20'

    ]

  );


  print(

    '04E | Optical class areas (km2; 20m grid)',

    summary

  );


  print(

    'Source-minute bands: elapsed minutes since Dec 1 00:00 EAT; per-pixel latest clear observation.'

  );


  // ========================================================================
  // 22. OPTICAL MAP VISUALIZATION
  // ========================================================================

  var indexVis = {

    min: -0.5,

    max: 0.5,

    palette: [

      'A96F34',

      'FFFFFF',

      '1163C4'

    ]

  };


  Map.addLayer(

    e.select('MNDWI').clip(AOI),

    indexVis,

    '20 Dec optical MNDWI',

    false

  );


  Map.addLayer(

    delta.clip(AOI),

    indexVis,

    'Optical MNDWI change',

    false

  );


  Map.addLayer(

    cls,

    classVis,

    '20 Dec | Optical new-water screening',

    true

  );


  // ========================================================================
  // 23. OPTICAL DATA EXPORTS
  // ========================================================================

  var product = cls

    .addBands(o.support)

    .addBands(

      p.rename([

        'pre_MNDWI',

        'pre_NDWI'

      ])

    )

    .addBands(

      e.rename([

        'event_MNDWI',

        'event_NDWI'

      ])

    )

    .addBands(delta)

    .addBands(historic)

    .addBands(

      pre.select('source_minute_EAT')

        .rename('pre_source_minute_EAT')

    )

    .addBands(

      after.select('source_minute_EAT')

        .rename('event_source_minute_EAT')

    );


  exportImage(

    product,

    'DFW_20261220_OPTICAL_WATER_CANDIDATES',

    optGrid

  );


  exportTable(

    summary,

    'DFW_20261220_OPTICAL_CLASS_AREA'

  );

}


// ============================================================================
// 04F. MULTI-TEMPORAL OBSERVATION PROVENANCE
// ============================================================================

// This is an observation coverage product.
// It is NOT a fused same-date flood extent.

function coverageAnalysis() {


  var sar = sarSupport()

    .reproject(grid(CONFIG.QA_SCALE));


  var opt = opticalProducts()

    .support

    .reproject(grid(CONFIG.QA_SCALE));


  // 0 = Neither sensor
  // 1 = Sentinel-1 only
  // 2 = Sentinel-2 only
  // 3 = Both sensors, different acquisition dates

  var prov = sar

    .add(opt.multiply(2))

    .rename('observation_source')

    .toByte()

    .clip(AOI);


  var areas = areaSums(

    ee.Image.cat(

      [0, 1, 2, 3].map(function(i) {

        return prov.eq(i)

          .rename('source_' + i);

      })

    ),

    CONFIG.QA_SCALE

  );


  print(

    '04F | Observation provenance area (m2): 0 neither, 1 SAR only, 2 optical only, 3 both',

    areas

  );


  print(

    '04F | Multi-date paired observation coverage (%)',

    areaKm2(

      prov.gt(0),

      CONFIG.QA_SCALE

    )

    .divide(

      areaKm2(

        ee.Image.constant(1),

        CONFIG.QA_SCALE

      )

    )

    .multiply(100)

  );


  Map.addLayer(

    prov,

    {

      min: 0,

      max: 3,

      palette: [

        '737373',

        '245EAD',

        '259B67',

        '7D55BA'

      ]

    },

    'Observation provenance | 15 Dec SAR and 20 Dec optical',

    true

  );


  exportImage(

    prov,

    'DFW_MULTIDATE_OBSERVATION_PROVENANCE',

    grid(CONFIG.QA_SCALE)

  );

}


// ============================================================================
// 24. EXECUTION MODE CONTROLLER
// ============================================================================

if (CONFIG.MODE === 'SAR') {

  sarAnalysis();

} else if (CONFIG.MODE === 'OPTICAL') {

  opticalAnalysis();

} else if (CONFIG.MODE === 'COVERAGE') {

  coverageAnalysis();

} else {

  print('STOP | Unknown MODE');

}


// ============================================================================
// END OF PHASE 04
// ============================================================================

// ============================================================================
// DAR FLOODWATCH
// PHASE 05 — INDEPENDENT VALIDATION & ACCURACY ASSESSMENT
// VERSION 01
// ============================================================================

// ============================================================================
// 05.0 | PROJECT CONFIGURATION
// ============================================================================

var CONFIG = {

  MODE: 'SAR22_SAMPLES',

EXPORT_PRODUCTS: true,

FOLDER: 'DAR_FLOODWATCH_PHASE_05_CORRECTED',

  CRS: 'EPSG:32737',

  SEED: 20261222,

  CLASS_VALUES: [1, 2, 3, 4],

  CLASS_POINTS: [40, 80, 80, 40],

  INVENTORY_END: '2026-12-23'

};

print('SAR 15 Prediction Asset', sarPrediction);

print('SAR 22 Prediction Asset', sar22Prediction);

// ============================================================================
// 05.1 | STUDY AREA AND TIME CONFIGURATION
// ============================================================================

var TZ = 'Africa/Dar_es_Salaam';

var AOI = ee.FeatureCollection(table).geometry();

function eat(date) {
  return ee.Date(date + 'T00:00:00', TZ);
}

function timeEAT(im) {
  return im.date().format('yyyy-MM-dd HH:mm:ss', TZ);
}

Map.setOptions('SATELLITE');

Map.centerObject(AOI, 10);

Map.addLayer(
  ee.FeatureCollection(table).style({
    color: '00FFFF',
    fillColor: '00000000',
    width: 2
  }),
  {},
  'Dar es Salaam Boundary'
);

print('========================================');
print('DAR FLOODWATCH — PHASE 05');
print('========================================');

print('Execution mode', CONFIG.MODE);

print('Project configuration', CONFIG);


// ============================================================================
// 05.2 | EXPORT FUNCTION
// ============================================================================

function tableExport(fc, name, fields) {

  if (!CONFIG.EXPORT_PRODUCTS) return;

  Export.table.toDrive({

    collection: fc,

    description: name,

    folder: CONFIG.FOLDER,

    fileNamePrefix: name,

    fileFormat: 'CSV',

    selectors: fields

  });

}


// ============================================================================
// 05A | INDEPENDENT REFERENCE DATA INVENTORY
// ============================================================================

function inventory() {

  var start = eat('2026-12-01');

  var eventStart = eat('2026-12-15');

  var end = eat(CONFIG.INVENTORY_END);


  // --------------------------------------------------------------------------
  // A. Area calculation
  // --------------------------------------------------------------------------

  function area(mask) {

    return ee.Number(

      ee.Image.pixelArea()

        .multiply(
          ee.Image(mask).unmask(0, false)
        )

        .rename('a')

        .reduceRegion({

          reducer: ee.Reducer.sum(),

          geometry: AOI,

          crs: CONFIG.CRS,

          scale: 60,

          maxPixels: 1e8,

          tileScale: 4

        })

        .get('a')

    );

  }

  var aoiArea = area(ee.Image.constant(1));


  // --------------------------------------------------------------------------
  // B. Valid pixel support
  // --------------------------------------------------------------------------

  function commonValid(im, bands) {

    return im.select(bands)

      .mask()

      .reduce(ee.Reducer.min())

      .gt(0);

  }


  // --------------------------------------------------------------------------
  // C. Convert satellite imagery metadata into a reference table
  // --------------------------------------------------------------------------

  function toTable(col, sensor, clearMask, role) {

    return ee.FeatureCollection(

      col.toList(col.size().max(1)).map(function(obj) {

        var im = ee.Image(obj);

        var clear = area(clearMask(im));

        return ee.Feature(null, {

          sensor: sensor,

          image_id: im.get('system:index'),

          acquisition_EAT: timeEAT(im),

          period: ee.Algorithms.If(

            im.date().millis().lt(eventStart.millis()),

            'PRE_EVENT',

            'EVENT_OR_LATER'

          ),

          clear_aoi_pct_60m: clear

            .divide(aoiArea)

            .multiply(100),

          reference_role: role

        });

      })

    );

  }


  // --------------------------------------------------------------------------
  // D. Sentinel-2 quality screening
  // --------------------------------------------------------------------------

  function s2Clear(im) {

    var scl = im.select('SCL');

    return scl.eq(4)

      .or(scl.eq(5))

      .or(scl.eq(6))

      .and(
        commonValid(im, ['B3', 'B8', 'B11'])
      );

  }


  // --------------------------------------------------------------------------
  // E. Landsat quality screening
  // --------------------------------------------------------------------------

  function lsClear(im) {

    // QA_PIXEL bits 0–5:
    // Fill, dilated cloud, cirrus,
    // cloud, cloud shadow and snow.

    return im.select('QA_PIXEL')

      .bitwiseAnd(63)

      .eq(0)

      .and(
        im.select('QA_RADSAT').eq(0)
      )

      .and(
        commonValid(im, [
          'SR_B3',
          'SR_B5',
          'SR_B6'
        ])
      );

  }


  // --------------------------------------------------------------------------
  // F. Satellite collection function
  // --------------------------------------------------------------------------

  function collection(id) {

    return ee.ImageCollection(id)

      .filterBounds(AOI)

      .filterDate(start, end);

  }


  // --------------------------------------------------------------------------
  // G. Sentinel-2 reference imagery
  // --------------------------------------------------------------------------

  var s2 = toTable(

    collection('COPERNICUS/S2_SR_HARMONIZED'),

    'S2',

    s2Clear,

    'SAR cross-sensor candidate; not independent of S2 map'

  );


  // --------------------------------------------------------------------------
  // H. Landsat 8 reference imagery
  // --------------------------------------------------------------------------

  var l8 = toTable(

    collection('LANDSAT/LC08/C02/T1_L2'),

    'L8',

    lsClear,

    'Independent sensor candidate; check time and pixel support'

  );


  // --------------------------------------------------------------------------
  // I. Landsat 9 reference imagery
  // --------------------------------------------------------------------------

  var l9 = toTable(

    collection('LANDSAT/LC09/C02/T1_L2'),

    'L9',

    lsClear,

    'Independent sensor candidate; check time and pixel support'

  );


  // --------------------------------------------------------------------------
  // J. Combined optical inventory
  // --------------------------------------------------------------------------

  var optical = s2

    .merge(l8)

    .merge(l9)

    .sort('acquisition_EAT');

  print(

    '05A | Optical reference inventory (per scene/tile)',

    optical

  );

  print(

    '05A | Optical inventory, Dec 15 onward',

    optical.filter(
      ee.Filter.eq('period', 'EVENT_OR_LATER')
    )

  );


  // --------------------------------------------------------------------------
  // K. Sentinel-1 reference imagery inventory
  // --------------------------------------------------------------------------

  var sar = collection('COPERNICUS/S1_GRD')

    .filter(
      ee.Filter.eq('instrumentMode', 'IW')
    );

  var sarTable = ee.FeatureCollection(

    sar.toList(sar.size().max(1)).map(function(obj) {

      var im = ee.Image(obj);

      return ee.Feature(null, {

        image_id: im.get('system:index'),

        acquisition_EAT: timeEAT(im),

        acquisition_ms: im.date().millis(),

        orbit: im.get('relativeOrbitNumber_start'),

        pass: im.get('orbitProperties_pass'),

        platform: im.get('platform_number'),

        polarization: ee.List(

          im.get('transmitterReceiverPolarisation')

        ).join('+'),

        footprint_pct: im.geometry()

          .intersection(AOI, ee.ErrorMargin(10))

          .area(10)

          .divide(AOI.area(10))

          .multiply(100)

      });

    })

  ).sort('acquisition_EAT');


  print(

    '05A | SAR inventory (footprint, NOT valid pixel coverage)',

    sarTable

  );

  print(

    '05A | SAR acquisitions Dec 17 onward',

    sarTable.filter(

      ee.Filter.gte(

        'acquisition_ms',

        eat('2026-12-17').millis()

      )

    )

  );

  print(

    '05A | Reference rules',

    'Independent source, compatible time and resolution. ' +

    'Same input scenes are not independent validation.'

  );


  // --------------------------------------------------------------------------
  // L. Export reference inventory
  // --------------------------------------------------------------------------

  tableExport(

    optical,

    'DFW_05_OPTICAL_REFERENCE_INVENTORY',

    [

      'sensor',

      'image_id',

      'acquisition_EAT',

      'period',

      'clear_aoi_pct_60m',

      'reference_role'

    ]

  );

  tableExport(

    sarTable,

    'DFW_05_SAR_REFERENCE_INVENTORY',

    [

      'image_id',

      'acquisition_EAT',

      'orbit',

      'pass',

      'platform',

      'polarization',

      'footprint_pct'

    ]

  );

}


// ============================================================================
// 05B | STRATIFIED RANDOM VALIDATION SAMPLING
// ============================================================================

function sampleMap(asset, prefix, targetDate, expectedScale) {


  // --------------------------------------------------------------------------
  // A. Original classification grid
  // --------------------------------------------------------------------------

  var raw = ee.Image(asset)

    .select([0])

    .rename('map_class');

  var proj = raw.projection();

  var info = proj.getInfo();

  var scale = proj.nominalScale().getInfo();


  print(

    '05B | Original image bands',

    ee.Image(asset).bandNames()

  );

  print(

    '05B | Native sampling projection',

    info

  );


  // --------------------------------------------------------------------------
  // B. Projection and spatial resolution QA
  // --------------------------------------------------------------------------

  if (

    info.crs !== CONFIG.CRS ||

    Math.abs(scale - expectedScale) > 0.01

  ) {

    throw new Error(

      'STOP: Unexpected asset CRS or pixel size. ' +

      'Check Phase 04 export.'

    );

  }


  // --------------------------------------------------------------------------
  // C. Valid classification codes
  // --------------------------------------------------------------------------

  var cls = raw.updateMask(

    raw.gte(0)

      .and(raw.lte(4))

      .and(raw.eq(raw.round()))

  )

    .toInt16()

    .clip(AOI);


  // Class 0 represents no observation.
  // Exclude it from the validation sampling frame.

  var observed = cls.updateMask(

    cls.gte(1)

  );


  // --------------------------------------------------------------------------
  // D. Stratified random sampling
  // --------------------------------------------------------------------------

  var sample = observed

    .addBands(
      ee.Image.pixelCoordinates(proj)
    )

    .stratifiedSample({

      numPoints: 40,

      classBand: 'map_class',

      region: AOI,

      projection: proj,

      seed: CONFIG.SEED,

      classValues: CONFIG.CLASS_VALUES,

      classPoints: CONFIG.CLASS_POINTS,

      geometries: true,

      dropNulls: true,

      tileScale: 4

    })

    .map(function(f) {

      var xy = f.geometry()

        .transform('EPSG:4326', 1)

        .coordinates();

      var id = ee.String(prefix)

        .cat('_')

        .cat(
          ee.Number(f.get('x')).format('%.0f')
        )

        .cat('_')

        .cat(
          ee.Number(f.get('y')).format('%.0f')
        );

      return f.set({

        sample_id: id,

        lon: xy.get(0),

        lat: xy.get(1),

        target_EAT: targetDate,

        pixel_size_m: expectedScale

      });

    })

    .sort('sample_id');


  // --------------------------------------------------------------------------
  // E. Sampling frame statistics
  // --------------------------------------------------------------------------

  var histogram = ee.Dictionary(

    cls.reduceRegion({

      reducer: ee.Reducer.frequencyHistogram().unweighted(),

      geometry: AOI,

      crs: info.crs,

      crsTransform: info.transform,

      maxPixels: 1e8,

      tileScale: 4

    }).get('map_class')

  );


  var sampleCounts = ee.Dictionary(

    sample.aggregate_histogram('map_class')

  );


  var observedN = ee.Number(0);

  CONFIG.CLASS_VALUES.forEach(function(k) {

    observedN = observedN.add(

      ee.Number(
        histogram.get(String(k), 0)
      )

    );

  });


  // --------------------------------------------------------------------------
  // F. Stratification report
  // --------------------------------------------------------------------------

  var frame = ee.FeatureCollection(

    [0, 1, 2, 3, 4].map(function(k) {

      var n = ee.Number(

        histogram.get(String(k), 0)

      );

      var i = CONFIG.CLASS_VALUES.indexOf(k);

      return ee.Feature(null, {

        map_class: k,

        pixel_count: n,

        sample_count: sampleCounts.get(String(k), 0),

        requested_count: i < 0

          ? 0

          : CONFIG.CLASS_POINTS[i],

        fraction_of_observed_frame: k === 0

          ? 0

          : n.divide(observedN.max(1)),

        sampling_grid_m: expectedScale,

        role: k === 0

          ? 'NO_OBSERVATION_EXCLUDED'

          : k === 3

            ? 'UNCERTAINTY_STRATUM'

            : 'DECIDED_CLASS'

      });

    })

  );


  print(

    '05B | Sampling frame and achieved sample counts',

    frame

  );

  print(

    '05B | Total samples',

    sample.size()

  );


// ============================================================================
// 05C | BLIND REFERENCE INTERPRETATION
// ============================================================================

  // Reference coding:
  // -9 = Pending interpretation
  // -1 = Indeterminate reference
  //  0 = No new inundation / surface water
  //  1 = New inundation / surface water

  var review = sample.map(function(f) {

    return ee.Feature(f.geometry(), {

      sample_id: f.get('sample_id'),

      lon: f.get('lon'),

      lat: f.get('lat'),

      target_EAT: f.get('target_EAT'),

      pixel_size_m: expectedScale,

      ref_code: -9,

      independent: -9,

      time_ok: -9,

      spatial_ok: -9,

      ref_before_id: '',

      ref_before_EAT: '',

      ref_event_id: '',

      ref_event_EAT: '',

      notes: ''

    });

  });


  // Display sampling locations without predicted class labels.

  Map.addLayer(

    review.style({

      color: 'FFEA00',

      pointSize: 4,

      width: 1

    }),

    {},

    'Blind validation sample locations'

  );


  // --------------------------------------------------------------------------
  // Export master sampling dataset
  // --------------------------------------------------------------------------

  tableExport(

    sample,

    'DFW_05_' + prefix + '_MASTER',

    [

      'sample_id',

      'map_class',

      'x',

      'y',

      'lon',

      'lat',

      'target_EAT',

      'pixel_size_m'

    ]

  );


  // --------------------------------------------------------------------------
  // Export sampling frame
  // --------------------------------------------------------------------------

  tableExport(

    frame,

    'DFW_05_' + prefix + '_FRAME',

    [

      'map_class',

      'pixel_count',

      'sample_count',

      'requested_count',

      'fraction_of_observed_frame',

      'sampling_grid_m',

      'role'

    ]

  );


  // --------------------------------------------------------------------------
  // Export blind reference interpretation dataset
  // --------------------------------------------------------------------------

  tableExport(

    review,

    'DFW_05_' + prefix + '_BLIND_REVIEW',

    [

      'sample_id',

      'lon',

      'lat',

      'target_EAT',

      'pixel_size_m',

      'ref_code',

      'independent',

      'time_ok',

      'spatial_ok',

      'ref_before_id',

      'ref_before_EAT',

      'ref_event_id',

      'ref_event_EAT',

      'notes'

    ]

  );


  print(

    '05C | Validation status',

    'Pending independent reference labels. No accuracy computed.'

  );

}

// ============================================================================
// 05A.2 | ADDITIONAL SAR OBSERVATION QA
// DECEMBER 10–22, 2026
// ============================================================================

function qaSar22() {

  var QA_SCALE = 30;

  var ANGLE_THRESHOLD = 1;

  var PREFIX = 'COPERNICUS/S1_GRD/';


  // --------------------------------------------------------------------------
  // A. Original SAR pair — Orbit 6
  // --------------------------------------------------------------------------

  var oldPre = ee.Image(

    PREFIX +
    'S1C_IW_GRDH_1SDV_20261203T030439_20261203T030504_010604_015350_A611'

  );

  var oldEvent = ee.Image(

    PREFIX +
    'S1C_IW_GRDH_1SDV_20261215T030438_20261215T030503_010779_01593E_F13B'

  );


  // --------------------------------------------------------------------------
  // B. Additional SAR pair — Orbit 108
  // --------------------------------------------------------------------------

  var newPre = ee.Image(

    PREFIX +
    'S1C_IW_GRDH_1SDV_20261210T025628_20261210T025658_010706_0156BB_A0E6'

  );

  var newEvent = ee.Image(

    PREFIX +
    'S1C_IW_GRDH_1SDV_20261222T025628_20261222T025658_010881_015CA4_D153'

  );


  print('========================================');

  print('05A.2 | ADDITIONAL SAR OBSERVATION QA');

  print('========================================');


  print('Reference acquisition EAT',

    timeEAT(newPre)

  );

  print('Latest acquisition EAT',

    timeEAT(newEvent)

  );


  // --------------------------------------------------------------------------
  // C. Common QA grid
  // --------------------------------------------------------------------------

  var qaGrid = ee.Projection(CONFIG.CRS)

    .atScale(QA_SCALE);


  function validSar(im) {

    return im.select(['VV', 'VH'])

      .reproject(qaGrid)

      .mask()

      .reduce(ee.Reducer.min())

      .gt(0)

      .unmask(0, false)

      .toByte();

  }


  // --------------------------------------------------------------------------
  // D. Old and new paired observation support
  // --------------------------------------------------------------------------

  var oldSupport = validSar(oldPre)

    .and(validSar(oldEvent))

    .rename('old_support');


  var newSupport = validSar(newPre)

    .and(validSar(newEvent))

    .rename('new_support');


  // --------------------------------------------------------------------------
  // E. Incidence-angle compatibility
  // --------------------------------------------------------------------------

  var preAngle = newPre.select('angle')

    .reproject(qaGrid);


  var eventAngle = newEvent.select('angle')

    .reproject(qaGrid);


  var angleDifference = eventAngle

    .subtract(preAngle)

    .abs()

    .rename('angle_difference_deg')

    .updateMask(newSupport);


  var angleValid = angleDifference

    .mask()

    .gt(0)

    .unmask(0, false)

    .and(newSupport);


  var angleCompatible = angleDifference

    .lte(ANGLE_THRESHOLD)

    .unmask(0, false)

    .and(newSupport);


  print(

    '05A.2 | Incidence-angle difference statistics',

    angleDifference.reduceRegion({

      reducer: ee.Reducer.percentile([50, 95, 100]),

      geometry: AOI,

      crs: CONFIG.CRS,

      scale: QA_SCALE,

      maxPixels: 1e8,

      tileScale: 4

    })

  );


  // --------------------------------------------------------------------------
  // F. Additional spatial coverage
  // --------------------------------------------------------------------------

  var oldGap = oldSupport.not()

    .rename('old_gap');


  var newGapCoverage = angleCompatible

    .and(oldGap)

    .rename('new_gap_coverage');


  var sharedCoverage = oldSupport

    .and(angleCompatible)

    .rename('shared_coverage');


  var combinedCoverage = oldSupport

    .or(angleCompatible)

    .rename('combined_coverage');


  var remainingGap = combinedCoverage.not()

    .rename('remaining_gap');


  // --------------------------------------------------------------------------
  // G. Area calculation
  // --------------------------------------------------------------------------

  var areaStack = ee.Image.cat([

    ee.Image.constant(1).rename('aoi'),

    oldSupport,

    newSupport,

    angleValid.rename('angle_valid'),

    angleCompatible.rename('angle_compatible'),

    oldGap,

    newGapCoverage,

    sharedCoverage,

    combinedCoverage,

    remainingGap

  ]);


  var areas = areaStack

    .unmask(0, false)

    .multiply(ee.Image.pixelArea())

    .reduceRegion({

      reducer: ee.Reducer.sum(),

      geometry: AOI,

      crs: CONFIG.CRS,

      scale: QA_SCALE,

      maxPixels: 1e8,

      tileScale: 4

    });


  var aoi = ee.Number(areas.get('aoi'));

  var oldArea = ee.Number(areas.get('old_support'));

  var newArea = ee.Number(areas.get('new_support'));

  var validAngleArea = ee.Number(areas.get('angle_valid'));

  var compatibleArea = ee.Number(

    areas.get('angle_compatible')

  );

  var oldGapArea = ee.Number(areas.get('old_gap'));

  var addedArea = ee.Number(

    areas.get('new_gap_coverage')

  );

  var combinedArea = ee.Number(

    areas.get('combined_coverage')

  );

  var remainingArea = ee.Number(

    areas.get('remaining_gap')

  );


  // --------------------------------------------------------------------------
  // H. Coverage summary
  // --------------------------------------------------------------------------

  var summary = ee.Dictionary({

    qa_scale_m: QA_SCALE,

    aoi_km2: aoi.divide(1e6),

    original_SAR_coverage_pct:

      oldArea.divide(aoi).multiply(100),

    latest_SAR_paired_coverage_pct:

      newArea.divide(aoi).multiply(100),

    latest_SAR_angle_valid_coverage_pct:

      validAngleArea.divide(aoi).multiply(100),

    latest_SAR_angle_compatible_coverage_pct:

      compatibleArea.divide(aoi).multiply(100),

    angle_compatible_pct_of_angle_valid:

      ee.Algorithms.If(

        validAngleArea.gt(0),

        compatibleArea.divide(validAngleArea).multiply(100),

        null

      ),

    original_SAR_gap_km2:

      oldGapArea.divide(1e6),

    additional_observation_km2:

      addedArea.divide(1e6),

    original_gap_recovered_pct:

      ee.Algorithms.If(

        oldGapArea.gt(0),

        addedArea.divide(oldGapArea).multiply(100),

        null

      ),

    combined_multidate_SAR_coverage_pct:

      combinedArea.divide(aoi).multiply(100),

    remaining_unobserved_km2:

      remainingArea.divide(1e6),

    remaining_unobserved_pct:

      remainingArea.divide(aoi).multiply(100)

  });


  print(

    '05A.2 | Additional SAR coverage summary',

    summary

  );


  // --------------------------------------------------------------------------
  // I. Observation provenance
  // --------------------------------------------------------------------------

  // 0 = Neither SAR pair
  // 1 = December 15 pair only
  // 2 = December 22 pair only
  // 3 = Both SAR pairs

  var provenance = oldSupport

    .add(angleCompatible.multiply(2))

    .rename('sar_observation_provenance')

    .toByte()

    .clip(AOI);


  Map.addLayer(

    provenance,

    {

      min: 0,

      max: 3,

      palette: [

        '808080',

        '2563EB',

        '16A34A',

        '9333EA'

      ]

    },

    '05A.2 | Multi-date SAR observation provenance',

    true

  );


  Map.addLayer(

    newGapCoverage.selfMask().clip(AOI),

    {palette: ['00FF00']},

    '05A.2 | Newly observed former SAR gaps',

    false

  );


  Map.addLayer(

    remainingGap.selfMask().clip(AOI),

    {palette: ['FF0000']},

    '05A.2 | Remaining SAR gaps',

    false

  );


  print(

    '05A.2 | Interpretation warning',

    'Multi-date observation coverage is NOT simultaneous flood extent.'

  );

}

// ============================================================================
// 05A.3A | ALTERNATIVE REFERENCE SELECTION
// SENTINEL-1 — RELATIVE ORBIT 108
// ============================================================================

function sar22ReferenceSelection() {

  var QA_SCALE = 30;

  var ANGLE_LIMIT = 1;

  var MIN_SUPPORT_PCT = 95;

  var PREFIX = 'COPERNICUS/S1_GRD/';

  var qaGrid = ee.Projection(CONFIG.CRS)
    .atScale(QA_SCALE);


  // --------------------------------------------------------------------------
  // A. Confirmed primary reference and latest acquisition
  // --------------------------------------------------------------------------

  var pre = ee.Image(
    PREFIX +
    'S1C_IW_GRDH_1SDV_20261210T025628_20261210T025658_010706_0156BB_A0E6'
  );

  var event = ee.Image(
    PREFIX +
    'S1C_IW_GRDH_1SDV_20261222T025628_20261222T025658_010881_015CA4_D153'
  );


  // --------------------------------------------------------------------------
  // B. Original December 15 pair
  // --------------------------------------------------------------------------

  var oldPre = ee.Image(
    PREFIX +
    'S1C_IW_GRDH_1SDV_20261203T030439_20261203T030504_010604_015350_A611'
  );

  var oldEvent = ee.Image(
    PREFIX +
    'S1C_IW_GRDH_1SDV_20261215T030438_20261215T030503_010779_01593E_F13B'
  );


  // --------------------------------------------------------------------------
  // C. Valid SAR pixels
  // --------------------------------------------------------------------------

  function valid(im) {

    return im.select(['VV', 'VH'])

      .reproject(qaGrid)

      .mask()

      .reduce(ee.Reducer.min())

      .gt(0)

      .unmask(0, false);

  }


  // --------------------------------------------------------------------------
  // D. Incidence-angle compatibility
  // --------------------------------------------------------------------------

  function angleCompatible(a, b) {

    return a.select('angle')

      .reproject(qaGrid)

      .subtract(
        b.select('angle').reproject(qaGrid)
      )

      .abs()

      .lte(ANGLE_LIMIT)

      .unmask(0, false);

  }


  // --------------------------------------------------------------------------
  // E. Current observation support
  // --------------------------------------------------------------------------

  var currentSupport = valid(pre)

    .and(valid(event))

    .and(angleCompatible(pre, event));


  var oldSupport = valid(oldPre)

    .and(valid(oldEvent));


  var recoveredGap = currentSupport

    .and(oldSupport.not());


  // --------------------------------------------------------------------------
  // F. Area calculation function
  // --------------------------------------------------------------------------

  function areaKm2(mask) {

    return ee.Number(

      ee.Image(mask)

        .unmask(0, false)

        .multiply(ee.Image.pixelArea())

        .rename('area')

        .reduceRegion({

          reducer: ee.Reducer.sum(),

          geometry: AOI,

          crs: CONFIG.CRS,

          scale: QA_SCALE,

          maxPixels: 1e8,

          tileScale: 4

        })

        .get('area')

    ).divide(1e6);

  }


  var currentArea = areaKm2(currentSupport);

  var recoveredGapArea = areaKm2(recoveredGap);


  // --------------------------------------------------------------------------
  // G. Search compatible alternative references
  // --------------------------------------------------------------------------

  var candidates = ee.ImageCollection('COPERNICUS/S1_GRD')

    .filterBounds(AOI)

    .filterDate(

      eat('2026-10-01'),

      eat('2026-12-10')

    )

    .filter(
      ee.Filter.eq('instrumentMode', 'IW')
    )

    .filter(
      ee.Filter.eq('relativeOrbitNumber_start', 108)
    )

    .filter(
      ee.Filter.eq('orbitProperties_pass', 'DESCENDING')
    )

    .filter(
      ee.Filter.eq('platform_number', 'C')
    )

    .filter(
      ee.Filter.eq('resolution_meters', 10)
    )

    .filter(
      ee.Filter.listContains(
        'transmitterReceiverPolarisation', 'VV'
      )
    )

    .filter(
      ee.Filter.listContains(
        'transmitterReceiverPolarisation', 'VH'
      )
    )

    .sort('system:time_start', false);


  print(

    '05A.3A | Alternative reference count',

    candidates.size()

  );


  // --------------------------------------------------------------------------
  // H. Reference candidate QA
  // --------------------------------------------------------------------------

  var candidateTable = ee.FeatureCollection(

    candidates.toList(

      candidates.size().max(1)

    ).map(function(obj) {

      var alt = ee.Image(obj);


      var threeDateSupport = currentSupport

        .and(valid(alt))

        .and(angleCompatible(alt, pre))

        .and(angleCompatible(alt, event));


      var gapSupport = threeDateSupport

        .and(recoveredGap);


      var commonArea = areaKm2(threeDateSupport);

      var gapArea = areaKm2(gapSupport);


      var supportPct = commonArea

        .divide(currentArea.max(1e-9))

        .multiply(100);


      var gapPct = gapArea

        .divide(recoveredGapArea.max(1e-9))

        .multiply(100);


      var qaPass = currentArea.gt(0)

        .and(recoveredGapArea.gt(0))

        .and(supportPct.gte(MIN_SUPPORT_PCT))

        .and(gapPct.gte(MIN_SUPPORT_PCT));


      return ee.Feature(null, {

        image_id: alt.get('system:index'),

        acquisition_EAT: timeEAT(alt),

        acquisition_ms: alt.date().millis(),

        relative_orbit: alt.get(
          'relativeOrbitNumber_start'
        ),

        platform: alt.get('platform_number'),

        days_before_primary_reference:

          pre.date().difference(alt.date(), 'day'),

        three_date_common_km2: commonArea,

        common_support_pct: supportPct,

        recovered_gap_support_km2: gapArea,

        recovered_gap_support_pct: gapPct,

        qa_status: ee.Algorithms.If(

          qaPass,

          'PASS',

          'CONDITIONAL'

        )

      });

    })

  );


  // --------------------------------------------------------------------------
  // I. Rank alternative references
  // --------------------------------------------------------------------------

  var ranked = candidateTable

    .sort('recovered_gap_support_pct', false);


  var eligible = candidateTable

    .filter(ee.Filter.eq('qa_status', 'PASS'))

    .sort('acquisition_ms', false);


  print(

    '05A.3A | Current paired support (km2)',

    currentArea

  );

  print(

    '05A.3A | Recovered gap area (km2)',

    recoveredGapArea

  );

  print(

    '05A.3A | Ranked alternative references',

    ranked

  );

  print(

    '05A.3A | Eligible alternative reference count',

    eligible.size()

  );

  print(

    '05A.3A | Recommended alternative reference',

    eligible.limit(1)

  );


  // --------------------------------------------------------------------------
  // J. QA status
  // --------------------------------------------------------------------------

  print(

    '05A.3A | Reference selection status',

    ee.Algorithms.If(

      eligible.size().gt(0),

      'PASS — Compatible alternative reference available',

      'CONDITIONAL — No alternative meets the selected QA thresholds'

    )

  );

}


// ============================================================================
// 05A.3B | DECEMBER 22 SAR CHANGE DETECTION
// DUAL-REFERENCE FLOOD CANDIDATE SCREENING
// ============================================================================

function sar22Screening() {

  var SAR_SCALE = 10;

  var QA_SCALE = 30;

  var ANGLE_LIMIT = 1;

  var VV_DARK = -15;

  var VH_DARK = -20;

  var VV_DROP = 3;

  var VH_DROP = 2;

  var SLOPE_MAX = 5;

  var JRC_FREQ = 90;

  var PREFIX = 'COPERNICUS/S1_GRD/';

  var grid = ee.Projection(CONFIG.CRS)
    .atScale(SAR_SCALE);

  var buffered = AOI.buffer(100);
  
  // EXPORT DECEMBER 22 CLASSIFICATION TO GEE ASSETS

var sar22GridInfo = grid.getInfo();

Export.image.toAsset({

  image: cls.toByte().set({
    target_date: '2026-12-22',
    relative_orbit: 108
  }),

  description: 'DFW_SAR_SCREENING_20261222_V2',

  assetId: 'projects/agriculture-506414/assets/DFW_SAR_SCREENING_20261222_V2',

  region: AOI,

  crs: sar22GridInfo.crs,

  crsTransform: sar22GridInfo.transform,

  pyramidingPolicy: {
    '.default': 'mode'
  },

  maxPixels: 1e9

});


  // --------------------------------------------------------------------------
  // A. Sentinel-1 images
  // --------------------------------------------------------------------------

  var ALT = ee.Image(

    PREFIX +
    'S1C_IW_GRDH_1SDV_20261128T025629_20261128T025658_010531_0150E3_FDA1'

  );

  var PRE = ee.Image(

    PREFIX +
    'S1C_IW_GRDH_1SDV_20261210T025628_20261210T025658_010706_0156BB_A0E6'

  );

  var EVENT = ee.Image(

    PREFIX +
    'S1C_IW_GRDH_1SDV_20261222T025628_20261222T025658_010881_015CA4_D153'

  );


  var OLD_PRE = ee.Image(

    PREFIX +
    'S1C_IW_GRDH_1SDV_20261203T030439_20261203T030504_010604_015350_A611'

  );

  var OLD_EVENT = ee.Image(

    PREFIX +
    'S1C_IW_GRDH_1SDV_20261215T030438_20261215T030503_010779_01593E_F13B'

  );


  print('========================================');

  print('05A.3B | DECEMBER 22 SAR SCREENING');

  print('========================================');


  print('Alternative reference', timeEAT(ALT));

  print('Primary reference', timeEAT(PRE));

  print('Latest observation', timeEAT(EVENT));


  // --------------------------------------------------------------------------
  // B. SAR alignment and valid pixel support
  // --------------------------------------------------------------------------

  function aligned(im) {

    return im.select(['VV', 'VH'])

      .clip(buffered)

      .reproject(grid);

  }


  function valid(im) {

    return im.mask()

      .reduce(ee.Reducer.min())

      .gt(0)

      .unmask(0, false)

      .toByte();

  }


  function angleOK(a, b) {

    return a.select('angle')

      .reproject(grid)

      .subtract(

        b.select('angle').reproject(grid)

      )

      .abs()

      .lte(ANGLE_LIMIT)

      .unmask(0, false);

  }


  var p = aligned(PRE);

  var a = aligned(ALT);

  var e = aligned(EVENT);


  var common2 = valid(p)

    .and(valid(e))

    .and(angleOK(PRE, EVENT))

    .rename('common_primary');


  var common3 = common2

    .and(valid(a))

    .and(angleOK(ALT, PRE))

    .and(angleOK(ALT, EVENT))

    .rename('common_three');


  // --------------------------------------------------------------------------
  // C. Speckle reduction — 3 x 3 median
  // --------------------------------------------------------------------------

  function median3(im, support) {

    return im.updateMask(support)

      .focalMedian({

        radius: 1,

        kernelType: 'square',

        units: 'pixels'

      })

      .updateMask(support)

      .reproject(grid);

  }


  var pm = median3(p, common2);

  var em = median3(e, common2);


  var p3 = median3(p, common3);

  var a3 = median3(a, common3);

  var e3 = median3(e, common3);


  // --------------------------------------------------------------------------
  // D. Backscatter change
  // --------------------------------------------------------------------------

  var primaryDelta = em.subtract(pm);

  var primaryDelta3 = e3.subtract(p3);

  var alternativeDelta = e3.subtract(a3);

  var preReferenceDelta = p3.subtract(a3);


  function changeStats(im) {

    return im.reduceRegion({

      reducer: ee.Reducer.percentile([5, 25, 50, 75, 95]),

      geometry: AOI,

      crs: CONFIG.CRS,

      scale: QA_SCALE,

      maxPixels: 1e8,

      tileScale: 8

    });

  }


  print(

    '05A.3B | Pre-reference change percentiles (dB)',

    changeStats(preReferenceDelta)

  );


  print(

    '05A.3B | Event-minus-primary change percentiles (dB)',

    changeStats(primaryDelta)

  );


  print(

    '05A.3B | Event-minus-alternative change percentiles (dB)',

    changeStats(alternativeDelta)

  );


  // --------------------------------------------------------------------------
  // E. Water-like backscatter and change thresholds
  // --------------------------------------------------------------------------

  function dark(im) {

    return im.select('VV').lte(VV_DARK)

      .and(

        im.select('VH').lte(VH_DARK)

      );

  }


  function bothDrop(delta, vv, vh) {

    return delta.select('VV').lte(-vv)

      .and(

        delta.select('VH').lte(-vh)

      );

  }


  function candidate(ref, after, vv, vh) {

    return dark(after)

      .and(

        bothDrop(after.subtract(ref), vv, vh)

      )

      .and(

        dark(ref).not()

      );

  }


  // --------------------------------------------------------------------------
  // F. Primary and alternative reference agreement
  // --------------------------------------------------------------------------

  var primary = candidate(

    pm, em, VV_DROP, VH_DROP

  ).unmask(0, false);


  var primary3 = candidate(

    p3, e3, VV_DROP, VH_DROP

  ).unmask(0, false);


  var alternative = candidate(

    a3, e3, VV_DROP, VH_DROP

  ).unmask(0, false);


  var agreement = primary3

    .and(alternative)

    .and(common3)

    .rename('dual_reference_agreement');


  // --------------------------------------------------------------------------
  // G. Terrain and land-cover context
  // --------------------------------------------------------------------------

  var lc = ee.ImageCollection('ESA/WorldCover/v200')

    .first()

    .select('Map')

    .clip(AOI);


  var demGrid = ee.Projection(CONFIG.CRS)

    .atScale(30);


  var dem = ee.ImageCollection('COPERNICUS/DEM/GLO30')

    .filterBounds(buffered)

    .select('DEM')

    .mosaic()

    .setDefaultProjection(demGrid)

    .clip(buffered);


  var slope = ee.Terrain.slope(

    dem.reproject(demGrid)

  ).rename('slope_deg');


  var jrc = ee.Image(

    'JRC/GSW1_4/GlobalSurfaceWater'

  ).select('occurrence');


  var historicalWater = jrc

    .unmask(0, false)

    .gte(JRC_FREQ)

    .rename('historical_water_flag');


  var urban = lc.eq(50)

    .unmask(0, false);


  var steep = slope.gt(SLOPE_MAX)

    .unmask(0, false);


  var coastal = lc.eq(80)

    .or(lc.eq(90))

    .or(lc.eq(95))

    .unmask(0, false);


  var contextValid = valid(lc)

    .and(valid(slope));


  // --------------------------------------------------------------------------
  // H. Conservative flood candidate classification
  // --------------------------------------------------------------------------

  var refDark = dark(pm)

    .unmask(0, false);


  var altDark = dark(a3)

    .unmask(0, false);


  var postDark = dark(em)

    .unmask(0, false);


  var oneDrop = primaryDelta.select('VV')

    .lte(-VV_DROP)

    .or(

      primaryDelta.select('VH').lte(-VH_DROP)

    )

    .unmask(0, false);


  var caution = urban

    .or(steep)

    .or(coastal)

    .or(historicalWater)

    .or(refDark)

    .or(altDark)

    .or(contextValid.not())

    .or(common3.not());


  var uncertain = primary

    .or(alternative)

    .or(postDark.and(oneDrop))

    .or(caution);


  var strongCandidate = agreement

    .and(caution.not());


  var persistentWater = refDark

    .and(altDark)

    .and(postDark)

    .and(historicalWater)

    .and(common3);


  // Class definitions:
  // 0 = No valid primary paired observation
  // 1 = No detected SAR darkening evidence
  // 2 = Dual-reference darkening candidate
  // 3 = Uncertain or context caution
  // 4 = Persistent reference water-like signal


  var cls = ee.Image.constant(1)

    .toByte()

    .clip(AOI)

    .reproject(grid)

    .where(uncertain, 3)

    .where(strongCandidate, 2)

    .where(persistentWater, 4)

    .where(common2.not(), 0)

    .rename('sar_class')

    .clip(AOI);


  // --------------------------------------------------------------------------
  // I. Original SAR observation gap
  // --------------------------------------------------------------------------

  var oldSupport = valid(aligned(OLD_PRE))

    .and(valid(aligned(OLD_EVENT)));


  var oldGap = oldSupport.not()

    .clip(AOI);


  var recoveredGap = oldGap

    .and(common2)

    .rename('recovered_gap');


  // --------------------------------------------------------------------------
  // J. Area statistics
  // --------------------------------------------------------------------------

  function areaSums(im) {

    return im.unmask(0, false)

      .multiply(ee.Image.pixelArea())

      .reduceRegion({

        reducer: ee.Reducer.sum(),

        geometry: AOI,

        crs: CONFIG.CRS,

        scale: QA_SCALE,

        maxPixels: 1e8,

        tileScale: 8

      });

  }


  // --------------------------------------------------------------------------
  // K. Threshold sensitivity
  // --------------------------------------------------------------------------

  var scenarios = [

    [2, 1.5],

    [3, 2],

    [4, 3]

  ];


  var sensitivity = ee.FeatureCollection(

    scenarios.map(function(t, i) {

      var primaryTest = candidate(

        p3, e3, t[0], t[1]

      );

      var alternativeTest = candidate(

        a3, e3, t[0], t[1]

      );

      var bothTest = primaryTest

        .and(alternativeTest);


      var areas = areaSums(

        ee.Image.cat([

          primaryTest.rename('primary'),

          alternativeTest.rename('alternative'),

          bothTest.rename('both'),

          bothTest.and(recoveredGap).rename('gap_both'),

          bothTest.and(caution.not()).rename('screened')

        ])

      );


      return ee.Feature(null, {

        scenario: i + 1,

        VV_drop_dB: t[0],

        VH_drop_dB: t[1],

        primary_km2:

          ee.Number(areas.get('primary')).divide(1e6),

        alternative_km2:

          ee.Number(areas.get('alternative')).divide(1e6),

        both_references_km2:

          ee.Number(areas.get('both')).divide(1e6),

        recovered_gap_candidate_km2:

          ee.Number(areas.get('gap_both')).divide(1e6),

        context_screened_candidate_km2:

          ee.Number(areas.get('screened')).divide(1e6),

        qa_grid_m: QA_SCALE

      });

    })

  );


  print(

    '05A.3B | Threshold sensitivity',

    sensitivity

  );


  // --------------------------------------------------------------------------
  // L. Classification area assessment
  // --------------------------------------------------------------------------

  var labels = [

    'No valid SAR observation',

    'No detected SAR darkening evidence',

    'Dual-reference darkening candidate',

    'Uncertain or context caution',

    'Persistent reference water-like signal'

  ];


  var areaBands = [];

  [0, 1, 2, 3, 4].forEach(function(k) {

    areaBands.push(

      cls.eq(k).rename('class_' + k)

    );

    areaBands.push(

      cls.eq(k)

        .and(recoveredGap)

        .rename('gap_class_' + k)

    );

  });


  var classAreas = areaSums(

    ee.Image.cat(areaBands)

  );


  var summary = ee.FeatureCollection(

    [0, 1, 2, 3, 4].map(function(k) {

      return ee.Feature(null, {

        class_code: k,

        class_label: labels[k],

        area_km2:

          ee.Number(

            classAreas.get('class_' + k)

          ).divide(1e6),

        recovered_gap_area_km2:

          ee.Number(

            classAreas.get('gap_class_' + k)

          ).divide(1e6),

        qa_grid_m: QA_SCALE

      });

    })

  );


  print(

    '05A.3B | December 22 SAR class areas',

    summary

  );


  // --------------------------------------------------------------------------
// M. Authoritative classification summary
// --------------------------------------------------------------------------

var class2Row = ee.Feature(

  summary.filter(

    ee.Filter.eq('class_code', 2)

  ).first()

);


var observedClasses = summary.filter(

  ee.Filter.neq('class_code', 0)

);


var finalSummary = ee.Dictionary({

  mapped_aoi_km2:

    summary.aggregate_sum('area_km2'),

  observed_class_area_km2:

    observedClasses.aggregate_sum('area_km2'),

  recovered_gap_km2:

    summary.aggregate_sum('recovered_gap_area_km2'),

  dual_reference_screened_candidate_km2:

    class2Row.get('area_km2'),

  candidate_within_recovered_gap_km2:

    class2Row.get('recovered_gap_area_km2')

});


print(

  '05A.3B | Final classification summary',

  finalSummary

);
  // --------------------------------------------------------------------------
  // N. Map visualisation
  // --------------------------------------------------------------------------

  var classVis = {

    min: 0,

    max: 4,

    palette: [

      '777777',

      'D9E6D9',

      '006BCC',

      'E6A230',

      '233B75'

    ]

  };


  var changeVis = {

    min: -8,

    max: 8,

    palette: [

      '145BC6',

      'FFFFFF',

      'C93030'

    ]

  };


  Map.addLayer(

    recoveredGap.selfMask().clip(AOI),

    {palette: ['00FF00']},

    '22 Dec | Recovered SAR observation gap',

    true

  );


  Map.addLayer(

    primaryDelta.select('VV').clip(AOI),

    changeVis,

    '22 Dec | Primary VV change',

    false

  );


  Map.addLayer(

    agreement.selfMask().clip(AOI),

    {palette: ['00BFFF']},

    '22 Dec | Dual-reference agreement',

    false

  );


  Map.addLayer(

    cls,

    classVis,

    '22 Dec | SAR flood candidate screening',

    false

  );


  // --------------------------------------------------------------------------
  // O. Final export product
  // --------------------------------------------------------------------------

  var product = cls

    .addBands(common2.rename('sar_observed'))

    .addBands(common3.rename('three_date_support'))

    .addBands(agreement)

    .addBands(primary.rename('primary_candidate'))

    .addBands(recoveredGap)

    .addBands(urban.rename('urban_2021_flag'))

    .addBands(steep.rename('slope_caution'))

    .addBands(historicalWater)

    .addBands(slope)

    .addBands(

      primaryDelta.rename([

        'primary_delta_VV',

        'primary_delta_VH'

      ])

    )

    .addBands(

      alternativeDelta.rename([

        'alt_delta_VV',

        'alt_delta_VH'

      ])

    );


  if (CONFIG.EXPORT_PRODUCTS) {

    var projectionInfo = grid.getInfo();


    Export.image.toDrive({

      image: product

        .clip(AOI)

        .toFloat()

        .unmask(-9999, false),

      description: 'DFW_20261222_SAR_CANDIDATES',

      folder: CONFIG.FOLDER,

      fileNamePrefix: 'DFW_20261222_SAR_CANDIDATES',

      region: AOI,

      crs: projectionInfo.crs,

      crsTransform: projectionInfo.transform,

      maxPixels: 1e9,

      fileFormat: 'GeoTIFF',

      formatOptions: {

        cloudOptimized: true,

        noData: -9999

      }

    });


    tableExport(

      sensitivity,

      'DFW_20261222_SAR_SENSITIVITY',

      [

        'scenario',

        'VV_drop_dB',

        'VH_drop_dB',

        'primary_km2',

        'alternative_km2',

        'both_references_km2',

        'recovered_gap_candidate_km2',

        'context_screened_candidate_km2',

        'qa_grid_m'

      ]

    );


    tableExport(

      summary,

      'DFW_20261222_SAR_CLASS_AREAS',

      [

        'class_code',

        'class_label',

        'area_km2',

        'recovered_gap_area_km2',

        'qa_grid_m'

      ]

    );

  }


  print(

    '05A.3B | Scientific limitation',

    'December 22 candidate areas are not validated flood extent.'

  );

}
// ============================================================================
// 05.3 | EXECUTION MODE — UPDATED
// ============================================================================

if (CONFIG.MODE === 'INVENTORY') {

  inventory();

}

else if (CONFIG.MODE === 'SAR22_QA') {

  qaSar22();

}

else if (CONFIG.MODE === 'SAR22_REFERENCE') {

  sar22ReferenceSelection();

}

else if (CONFIG.MODE === 'SAR22_SCREENING') {

  sar22Screening();

}


// ============================================================================
// 05B.1 | DECEMBER 15 SAR VALIDATION SAMPLES
// ============================================================================

else if (CONFIG.MODE === 'SAR_SAMPLES') {

  sampleMap(

    sarPrediction,

    'SAR_20261215',

    '2026-12-15 06:04:38 EAT',

    10

  );

}


// ============================================================================
// 05B.2 | DECEMBER 20 OPTICAL VALIDATION SAMPLES
// ============================================================================

else if (CONFIG.MODE === 'OPTICAL_SAMPLES') {

  sampleMap(

    opticalPrediction,

    'OPTICAL_20261220',

    '2026-12-20 10:51:48-10:51:52 EAT (tile dependent)',

    20

  );

}


// ============================================================================
// 05B.3 | DECEMBER 22 SAR VALIDATION SAMPLES
// ============================================================================

else if (CONFIG.MODE === 'SAR22_SAMPLES') {

  sampleMap(

    sar22Prediction,

    'SAR_20261222',

    '2026-12-22 05:56:28 EAT',

    10

  );

}


// ============================================================================
// UNKNOWN MODE
// ============================================================================

else {

  throw new Error('Unknown execution MODE');

}

// ============================================================================
// END OF PHASE 05 — V01
// ============================================================================

// ============================================================================
// DAR FLOODWATCH
// PHASE 06A — POTENTIAL POPULATION EXPOSURE
// ============================================================================

var EXPORT_PRODUCTS = false;

var FOLDER = 'DAR_FLOODWATCH_PHASE_06';

var AOI = ee.FeatureCollection(
  'projects/ee-faizamsemo/assets/Dar'
).geometry();


// ============================================================================
// 01 | CLASSIFICATION ASSETS
// ============================================================================

var maps = [

  {
    date: '2026-12-15',
    sensor: 'SAR',
    grid: 10,
    expected: 91.90,
    id: 'projects/agriculture-506414/assets/DFW_SAR_CANDIDATE_SCREENING_20261215'
  },

  {
    date: '2026-12-20',
    sensor: 'Optical',
    grid: 20,
    expected: 51.60,
    id: 'projects/agriculture-506414/assets/DFW_20261220_OPTICAL_WATER_CANDIDATES'
  },

  {
    date: '2026-12-22',
    sensor: 'SAR',
    grid: 10,
    expected: 42.40,
    id: 'projects/agriculture-506414/assets/DFW_SAR_SCREENING_20261222_V2'
  }

];


// ============================================================================
// 02 | GHSL POPULATION DATA — 2025
// ============================================================================

var popCol = ee.ImageCollection(
  'JRC/GHSL/P2023A/GHS_POP'
).filterDate(

  '2025-01-01',

  '2026-01-01'

);

if (popCol.size().getInfo() !== 1) {

  throw new Error(
    'STOP: Expected one GHSL 2025 image.'
  );

}

var pop = ee.Image(popCol.first())
  .select('population_count');

var popGrid = pop.projection();

var popValid = pop.mask().gt(0)

  .and(pop.gte(0))

  .unmask(0, false);

var popCount = pop.updateMask(popValid)

  .unmask(0, false);


print('06A | GHSL 2025 population asset', pop);

print('06A | Native population projection', popGrid);

print(
  '06A | Native population resolution (m)',
  popGrid.nominalScale()
);


// ============================================================================
// 03 | POPULATION EXPOSURE FUNCTIONS
// ============================================================================

var names = [

  'c0', 'c1', 'c2', 'c3', 'c4',

  'missing', 'aoi'

];

var popNames = names.map(function(k) {

  return 'p_' + k;

});

var areaNames = names.map(function(k) {

  return 'a_' + k;

});


function analyse(m) {

  // --------------------------------------------------------------------------
  // A. Classification grid QA
  // --------------------------------------------------------------------------

  var raw = ee.Image(m.id).select([0]);

  var native = raw.projection();

  var info = native.getInfo();


  if (

    info.crs !== 'EPSG:32737' ||

    Math.abs(
      native.nominalScale().getInfo() - m.grid
    ) > 0.01

  ) {

    throw new Error(
      'STOP: Unexpected source grid for ' + m.date
    );

  }


  // --------------------------------------------------------------------------
  // B. AOI and valid classification
  // --------------------------------------------------------------------------

  var inside = ee.Image.constant(1)

    .toByte()

    .setDefaultProjection(native)

    .clip(AOI)

    .unmask(0, false)

    .reproject(native);


  var valid = raw.gte(0)

    .and(raw.lte(4))

    .and(raw.eq(raw.round()))

    .unmask(0, false);


  // --------------------------------------------------------------------------
  // C. Fractional class overlap
  // --------------------------------------------------------------------------

  var bands = [0, 1, 2, 3, 4].map(function(k) {

    return raw.eq(k)

      .unmask(0, false)

      .multiply(inside)

      .rename('c' + k)

      .toFloat();

  });


  bands.push(

    inside.and(valid.not())

      .rename('missing')

      .toFloat()

  );


  bands.push(

    inside.rename('aoi')

      .toFloat()

  );


  var fractions = ee.Image.cat(bands)

    .setDefaultProjection(native)

    .reduceResolution({

      reducer: ee.Reducer.mean(),

      maxPixels: 2048,

      bestEffort: false

    })

    .reproject(popGrid);


  // --------------------------------------------------------------------------
  // D. Population and spatial area estimation
  // --------------------------------------------------------------------------

  var population = fractions

    .multiply(popCount)

    .rename(popNames);


  var pixelArea = ee.Image.pixelArea()

    .reproject(popGrid);


  var area = fractions

    .multiply(pixelArea)

    .rename(areaNames);


  var knownPopArea = fractions.select('aoi')

    .multiply(pixelArea)

    .multiply(popValid)

    .rename('a_known_population');


  // The AOI fraction already accounts for the boundary.
  // Use a buffered region to avoid clipping boundary cells twice.

  var sums = population

    .addBands(area)

    .addBands(knownPopArea)

    .reduceRegion({

      reducer: ee.Reducer.sum(),

      geometry: AOI.buffer(300),

      crs: popGrid,

      maxPixels: 1e8,

      tileScale: 4

    });


  function n(k) {

    return ee.Number(sums.get(k));

  }


  // --------------------------------------------------------------------------
  // E. Population and area balance QA
  // --------------------------------------------------------------------------

  var totalArea = n('a_aoi');

  var totalPop = n('p_aoi');


  var partitionPop = n('p_c0')

    .add(n('p_c1'))

    .add(n('p_c2'))

    .add(n('p_c3'))

    .add(n('p_c4'))

    .add(n('p_missing'));


  var partitionArea = n('a_c0')

    .add(n('a_c1'))

    .add(n('a_c2'))

    .add(n('a_c3'))

    .add(n('a_c4'))

    .add(n('a_missing'));


  var observedArea = n('a_c1')

    .add(n('a_c2'))

    .add(n('a_c3'))

    .add(n('a_c4'));


  var coverage = observedArea

    .divide(totalArea)

    .multiply(100);


  var popError = partitionPop

    .subtract(totalPop)

    .abs();


  var areaError = partitionArea

    .subtract(totalArea)

    .abs()

    .divide(1e6);


  var qa = coverage.subtract(m.expected)

    .abs()

    .lte(1)

    .and(areaError.lte(0.1))

    .and(

      popError.lte(
        totalPop.multiply(0.0001).max(1)
      )

    );


  // --------------------------------------------------------------------------
  // F. Final exposure statistics
  // --------------------------------------------------------------------------

  return ee.Feature(null, {

    date_EAT: m.date,

    sensor: m.sensor,

    source_asset_id: m.id,

    population_model:
      'GHSL 2025 projected residential population',

    candidate_validation:
      'PENDING_INDEPENDENT_VALIDATION',

    mapped_aoi_km2:

      totalArea.divide(1e6),

    observation_coverage_pct:

      coverage,

    expected_coverage_pct:

      m.expected,

    population_data_area_pct:

      n('a_known_population')
        .divide(totalArea)
        .multiply(100),

    population_aoi:

      totalPop,

    population_no_observation:

      n('p_c0'),

    population_no_detected_evidence:

      n('p_c1'),

    population_candidate_overlap:

      n('p_c2'),

    population_uncertain_context:

      n('p_c3'),

    population_persistent_waterlike:

      n('p_c4'),

    population_missing_class:

      n('p_missing'),

    candidate_overlap_km2:

      n('a_c2').divide(1e6),

    uncertain_context_km2:

      n('a_c3').divide(1e6),

    population_balance_error:

      popError,

    area_balance_error_km2:

      areaError,

    qa_status:

      ee.Algorithms.If(qa, 'PASS', 'CHECK')

  });

}


// ============================================================================
// 04 | EXECUTE ALL THREE DATES
// ============================================================================

var results = ee.FeatureCollection(

  maps.map(analyse)

);


print(

  '06A | Date-specific population exposure screening',

  results

);


print(

  '06A | Caution',

  'Uniform allocation within each GHSL cell; ' +

  'not people confirmed flooded. Dates must not be summed.'

);


// ============================================================================
// 05 | MAP VISUALISATION
// ============================================================================

Map.centerObject(AOI, 10);


Map.addLayer(

  pop.clip(AOI),

  {

    min: 0,

    max: 300,

    palette: [

      'ffffff',

      'fdb863',

      'b2182b'

    ]

  },

  'GHSL 2025 population',

  false

);


// ============================================================================
// 06 | EXPORT RESULTS
// ============================================================================

if (EXPORT_PRODUCTS) {

  var failed = results

    .filter(ee.Filter.neq('qa_status', 'PASS'))

    .size()

    .getInfo();


  if (failed > 0) {

    throw new Error(
      'STOP: Population overlay QA not passed.'
    );

  }


  Export.table.toDrive({

    collection: results,

    description: 'DFW_06A_POPULATION_EXPOSURE',

    folder: FOLDER,

    fileNamePrefix: 'DFW_06A_POPULATION_EXPOSURE',

    fileFormat: 'CSV'

  });

}


// ====================================================
// 06A.1 | INDEPENDENT POPULATION DATA AUDIT
// ====================================================

var auditGrid = pop.projection().getInfo();

var nativePopulationTotal = pop.reduceRegion({
  reducer: ee.Reducer.sum(),
  geometry: AOI,
  crs: auditGrid.crs,
  crsTransform: auditGrid.transform,
  maxPixels: 1e9,
  tileScale: 4
});

print(
  '06A.1 | Independent GHSL population total',
  nativePopulationTotal
);

print(
  '06A.1 | AOI geometry area (km2)',
  AOI.area(1).divide(1e6)
);

print(
  '06A.1 | GHSL native projection',
  pop.projection()
);

print(
  '06A.1 | GHSL native resolution (m)',
  pop.projection().nominalScale()
);


// ====================================================
// 06A.2 | ADMINISTRATIVE BOUNDARY VERIFICATION
// ====================================================

var referenceDar = ee.FeatureCollection(
  'WM/geoLab/geoBoundaries/600/ADM1'
)
.filter(ee.Filter.eq('shapeGroup', 'TZA'))
.filter(ee.Filter.stringContains('shapeName', 'Dar'));

print(
  '06A.2 | Reference boundary matches',
  referenceDar.aggregate_array('shapeName')
);

print(
  '06A.2 | Reference boundary count',
  referenceDar.size()
);

if (referenceDar.size().getInfo() === 1) {

  var referenceGeometry = referenceDar.geometry();

  var commonGeometry = AOI.intersection(
    referenceGeometry, 30
  );

  var userArea = AOI.area(30);
  var referenceArea = referenceGeometry.area(30);
  var commonArea = commonGeometry.area(30);

  // Boundary comparison

  print('06A.2 | Boundary agreement', ee.Dictionary({

    user_AOI_km2: userArea.divide(1e6),

    reference_AOI_km2: referenceArea.divide(1e6),

    common_area_km2: commonArea.divide(1e6),

    user_overlap_pct:
      commonArea.divide(userArea).multiply(100),

    reference_overlap_pct:
      commonArea.divide(referenceArea).multiply(100),

    user_outside_reference_km2:
      userArea.subtract(commonArea).divide(1e6),

    reference_outside_user_km2:
      referenceArea.subtract(commonArea).divide(1e6)

  }));

  // Native GHSL population comparison

  function auditPopulation(geometry) {

    return ee.Number(pop.reduceRegion({

      reducer: ee.Reducer.sum(),

      geometry: geometry,

      crs: auditGrid.crs,

      crsTransform: auditGrid.transform,

      maxPixels: 1e9,

      tileScale: 4

    }).get('population_count'));

  }

  var userPopulation = auditPopulation(AOI);

  var referencePopulation = auditPopulation(
    referenceGeometry
  );

  var commonPopulation = auditPopulation(
    commonGeometry
  );

  var nbs2025 = ee.Number(5874418);

  print(
    '06A.2 | Population comparison',
    ee.Dictionary({

      user_GHSL_population: userPopulation,

      reference_GHSL_population:
        referencePopulation,

      common_GHSL_population:
        commonPopulation,

      population_outside_reference:
        userPopulation.subtract(commonPopulation),

      NBS_2025_population: nbs2025,

      reference_vs_NBS_difference_pct:
        referencePopulation.subtract(nbs2025)
        .divide(nbs2025).multiply(100)

    })
  );

  // Map visualization

  Map.addLayer(
    ee.FeatureCollection([ee.Feature(AOI)])
      .style({
        color: '00FFFF',
        fillColor: '00000000',
        width: 2
      }),
    {},
    'User AOI'
  );

  Map.addLayer(
    referenceDar.style({
      color: 'FF0000',
      fillColor: '00000000',
      width: 2
    }),
    {},
    'Reference administrative boundary'
  );

  Map.centerObject(AOI, 10);

} else {

  print('STOP: Reference boundary not uniquely identified.');

}

// ====================================================
// 06A.3 | ADMINISTRATIVE UNIT INVENTORY
// ====================================================

var adminTable = ee.FeatureCollection(
  'projects/ee-faizamsemo/assets/Dar'
);

print(
  '06A.3 | Number of features',
  adminTable.size()
);

print(
  '06A.3 | Attribute fields',
  adminTable.first().propertyNames()
);

print(
  '06A.3 | First five features',
  adminTable.limit(5)
);

// ====================================================
// DAR FLOODWATCH
// PHASE 06A.4 | ADMINISTRATIVE BOUNDARY PREPARATION
// ====================================================

// 01 | INPUT ASSETS

var originalDar = ee.FeatureCollection(
  'projects/ee-faizamsemo/assets/Dar'
);

var AOI = originalDar.geometry();

var wardsAll = ee.FeatureCollection(
  'projects/agriculture-506414/assets/en-1714652282-TANZANIA_2022PHC_WARD_SHAPEFILES'
);

print('06A.4 | Input ward asset', wardsAll);
print('06A.4 | Attribute schema',
  wardsAll.first().propertyNames());


// ====================================================
// 02 | AUTOMATIC REGION FIELD DETECTION
// ====================================================

function normalize(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');
}

var fields = wardsAll.first()
  .propertyNames().getInfo();

var nearby = wardsAll.filterBounds(
  AOI.bounds(100)
);

var regionCandidates = fields.filter(function(f) {
  return /reg|mkoa/i.test(f);
});

var regionField = null;
var regionValues = [];

regionCandidates.forEach(function(field) {

  if (regionField !== null) return;

  var values = nearby.aggregate_array(field)
    .distinct().getInfo();

  var matched = values.filter(function(value) {

    var n = normalize(value);

    return n === 'daressalaam' ||
           n === 'daressalaamregion';

  });

  if (matched.length > 0) {
    regionField = field;
    regionValues = matched;
  }

});

if (regionField === null) {
  throw new Error(
    'STOP: Region name field not identified. ' +
    'Check printed attribute schema.'
  );
}

print('06A.4 | Region field', regionField);
print('06A.4 | Region name', regionValues);


// ====================================================
// 03 | EXTRACT DAR ES SALAAM WARDS
// ====================================================

var darWards = wardsAll.filter(
  ee.Filter.inList(regionField, regionValues)
);

print('06A.4 | Dar ward count', darWards.size());

print(
  '06A.4 | Dar ward attribute sample',
  darWards.first().toDictionary()
);


// ====================================================
// 04 | IDENTIFY COUNCIL FIELD — CORRECTED
// ====================================================

var councilNames = [
  'Kinondoni',
  'Ilala',
  'Temeke',
  'Ubungo',
  'Kigamboni'
];

var councilField = 'counc_name';

var sourceCouncilValues = darWards
  .aggregate_array(councilField)
  .distinct()
  .sort()
  .getInfo();

function canonicalCouncil(value) {

  var n = normalize(value);

  if (n.indexOf('kinondoni') >= 0)
    return 'Kinondoni';

  if (n.indexOf('temeke') >= 0)
    return 'Temeke';

  if (n.indexOf('ubungo') >= 0)
    return 'Ubungo';

  if (n.indexOf('kigamboni') >= 0)
    return 'Kigamboni';

  if (n.indexOf('ilala') >= 0 ||
      n.indexOf('daressalaam') >= 0)
    return 'Ilala';

  return null;
}

var canonicalValues = sourceCouncilValues
  .map(canonicalCouncil);

var missingCouncils = councilNames.filter(
  function(name) {
    return canonicalValues.indexOf(name) === -1;
  }
);

var unmatchedValues = sourceCouncilValues.filter(
  function(value) {
    return canonicalCouncil(value) === null;
  }
);

print('06A.4 | Council field', councilField);

print(
  '06A.4 | Original council names',
  sourceCouncilValues
);

print(
  '06A.4 | Standardized council names',
  canonicalValues
);

print(
  '06A.4 | Missing councils',
  missingCouncils
);

print(
  '06A.4 | Unmatched council names',
  unmatchedValues
);

if (missingCouncils.length > 0 ||
    unmatchedValues.length > 0) {

  throw new Error(
    'STOP: Council name matching QA failed.'
  );

}

print('06A.4 | Council matching status', 'PASS');

// ====================================================
// 05 | CREATE FIVE COUNCIL BOUNDARIES
// ====================================================

var darCouncils = ee.FeatureCollection(

  councilNames.map(function(name) {

    var matchingNames = sourceCouncilValues
      .filter(function(value) {
        return canonicalCouncil(value) === name;
      });

    var subset = darWards.filter(
      ee.Filter.inList(councilField, matchingNames)
    );

    var geom = subset.geometry(30);

    return ee.Feature(geom, {

      council_name: name,

      ward_count: subset.size(),

      area_km2: geom.area(30).divide(1e6),

      boundary_source: 'NBS 2022 PHC wards'

    });

  })

);

print('06A.4 | Council count', darCouncils.size());

print(
  '06A.4 | Council inventory',
  darCouncils
);


// ====================================================
// 06 | ADMINISTRATIVE COVERAGE QA
// ====================================================

var nbsDarGeometry = darCouncils.geometry(30);

var originalArea = AOI.area(30);

var nbsArea = nbsDarGeometry.area(30);

var commonGeometry = AOI.intersection(
  nbsDarGeometry, 30
);

var commonArea = commonGeometry.area(30);

var assignedWards = ee.Number(
  darCouncils.aggregate_sum('ward_count')
);

var totalCouncilArea = ee.Number(
  darCouncils.aggregate_sum('area_km2')
);

print(
  '06A.4 | Administrative QA',
  ee.Dictionary({

    total_dar_wards: darWards.size(),

    assigned_wards: assignedWards,

    ward_count_difference:
      darWards.size().subtract(assignedWards),

    council_count: darCouncils.size(),

    original_AOI_km2:
      originalArea.divide(1e6),

    NBS_AOI_km2:
      nbsArea.divide(1e6),

    common_area_km2:
      commonArea.divide(1e6),

    original_AOI_overlap_pct:
      commonArea.divide(originalArea).multiply(100),

    NBS_AOI_overlap_pct:
      commonArea.divide(nbsArea).multiply(100),

    original_outside_NBS_km2:
      originalArea.subtract(commonArea).divide(1e6),

    NBS_outside_original_km2:
      nbsArea.subtract(commonArea).divide(1e6),

    council_overlap_km2:
      totalCouncilArea.subtract(nbsArea.divide(1e6))

  })
);


// ====================================================
// 07 | MAP VISUALIZATION
// ====================================================

Map.centerObject(AOI, 10);

Map.addLayer(

  darWards.style({
    color: 'FFFFFF',
    fillColor: '00000000',
    width: 1
  }),

  {},
  'NBS 2022 Ward Boundaries',
  false

);

Map.addLayer(

  darCouncils.style({
    color: 'FFFF00',
    fillColor: '00000000',
    width: 2
  }),

  {},
  'NBS Council Boundaries'

);

Map.addLayer(

  originalDar.style({
    color: '00FFFF',
    fillColor: '00000000',
    width: 2
  }),

  {},
  'Original Dar AOI'

);


// ====================================================
// PHASE 06A.5 | NBS 2026 POPULATION CALIBRATION
// ====================================================

// 08 | OFFICIAL NBS CONTROL TOTALS

var populationSpecs = [

  {
    name: 'Kinondoni',
    id: 1,
    band: 'kinondoni',
    target: 1092989
  },

  {
    name: 'Ilala',
    id: 2,
    band: 'ilala',
    target: 1846609
  },

  {
    name: 'Temeke',
    id: 3,
    band: 'temeke',
    target: 1500625
  },

  {
    name: 'Ubungo',
    id: 4,
    band: 'ubungo',
    target: 1211546
  },

  {
    name: 'Kigamboni',
    id: 5,
    band: 'kigamboni',
    target: 352185
  }

];

var NBS_TARGET = 6003954;

var calibrationCouncils = ee.FeatureCollection(

  populationSpecs.map(function(spec) {

    var council = ee.Feature(

      darCouncils.filter(

        ee.Filter.eq('council_name', spec.name)

      ).first()

    );

    return council.set({

      council_id: spec.id,

      nbs_population_2026: spec.target,

      population_source: 'NBS Population Projections 2023-2050'

    });

  })

);

print(
  '06A.5 | NBS population control totals',
  calibrationCouncils
);


// ====================================================
// 09 | GHSL NATIVE POPULATION GRID
// ====================================================

var ghsl2025 = ee.Image(

  ee.ImageCollection(
    'JRC/GHSL/P2023A/GHS_POP'
  )

  .filterDate('2025-01-01', '2026-01-01')

  .first()

).select('population_count');

var populationGrid = ghsl2025.projection();

var fineGrid = populationGrid.atScale(10);

var ghslValid = ghsl2025.mask()
  .gt(0)
  .and(ghsl2025.gte(0))
  .unmask(0, false);

var ghslCount = ghsl2025
  .updateMask(ghslValid)
  .unmask(0, false);

var calibrationRegion = nbsDarGeometry
  .bounds(100)
  .buffer(300, 100);

print(
  '06A.5 | Population native resolution',
  populationGrid.nominalScale()
);


// ====================================================
// 10 | RASTERIZE ADMINISTRATIVE UNITS
// ====================================================

var councilGrid = ee.Image.constant(0)

  .toByte()

  .setDefaultProjection(fineGrid)

  .paint(calibrationCouncils, 'council_id')

  .reproject(fineGrid);

var originalAOIMask = ee.Image.constant(0)

  .toByte()

  .setDefaultProjection(fineGrid)

  .paint(originalDar, 1)

  .reproject(fineGrid);


// ====================================================
// 11 | FRACTIONAL POPULATION CELL ALLOCATION
// ====================================================

function toPopulationFraction(binaryImage) {

  return binaryImage.toFloat()

    .reduceResolution({

      reducer: ee.Reducer.mean(),

      maxPixels: 1024,

      bestEffort: false

    })

    .reproject(populationGrid);

}

var councilFractions = ee.Image.cat(

  populationSpecs.map(function(spec) {

    return toPopulationFraction(

      councilGrid.eq(spec.id)

    ).rename(spec.band);

  })

);

var regionFraction = councilFractions

  .reduce(ee.Reducer.sum())

  .rename('region_fraction');


// ====================================================
// 12 | ORIGINAL GHSL POPULATION PER COUNCIL
// ====================================================

function nativeSum(image) {

  return image.reduceRegion({

    reducer: ee.Reducer.sum(),

    geometry: calibrationRegion,

    crs: populationGrid,

    maxPixels: 1e9,

    tileScale: 4

  });

}

var rawPopulationBands = councilFractions
  .multiply(ghslCount);

var rawTotals = nativeSum(rawPopulationBands);

print(
  '06A.5 | Raw GHSL council populations',
  rawTotals
);

// Ensure that every council has population support.

var rawCheck = rawTotals.getInfo();

populationSpecs.forEach(function(spec) {

  if (!(rawCheck[spec.band] > 0)) {

    throw new Error(

      'STOP: Invalid GHSL population for ' +
      spec.name

    );

  }

});


// ====================================================
// 13 | COUNCIL-SPECIFIC CALIBRATION FACTORS
// ====================================================

var calibratedBands = ee.Image.cat(

  populationSpecs.map(function(spec) {

    var raw = ee.Number(rawTotals.get(spec.band));

    var factor = ee.Number(spec.target).divide(raw);

    return rawPopulationBands

      .select(spec.band)

      .multiply(factor)

      .rename(spec.band);

  })

);

var population2026 = calibratedBands

  .reduce(ee.Reducer.sum())

  .rename('population_2026');

var calibratedTotals = nativeSum(calibratedBands);


// ====================================================
// 14 | POPULATION WITHIN ORIGINAL FLOOD AOI
// ====================================================

var insideOriginalBands = ee.Image.cat(

  populationSpecs.map(function(spec) {

    var factor = ee.Number(spec.target).divide(

      ee.Number(rawTotals.get(spec.band))

    );

    var jointFraction = toPopulationFraction(

      councilGrid.eq(spec.id)
        .and(originalAOIMask.eq(1))

    );

    return jointFraction

      .multiply(ghslCount)

      .multiply(factor)

      .rename(spec.band);

  })

);

var insideOriginalTotals = nativeSum(
  insideOriginalBands
);


// ====================================================
// 15 | COUNCIL CALIBRATION QA
// ====================================================

var populationCalibrationTable = ee.FeatureCollection(

  populationSpecs.map(function(spec) {

    var raw = ee.Number(rawTotals.get(spec.band));

    var target = ee.Number(spec.target);

    var factor = target.divide(raw);

    var estimated = ee.Number(
      calibratedTotals.get(spec.band)
    );

    var inside = ee.Number(
      insideOriginalTotals.get(spec.band)
    );

    var error = estimated.subtract(target).abs();

    return ee.Feature(null, {

      council_name: spec.name,

      ghsl_original_population: raw,

      nbs_target_2026: target,

      calibration_factor: factor,

      calibrated_population: estimated,

      population_inside_original_AOI: inside,

      population_outside_original_AOI:
        estimated.subtract(inside),

      absolute_error: error,

      qa_status: ee.Algorithms.If(
        error.lte(1), 'PASS', 'CHECK'
      )

    });

  })

);

print(
  '06A.5 | Council population calibration',
  populationCalibrationTable
);


// ====================================================
// 16 | REGIONAL POPULATION QA
// ====================================================

var calibratedRegionalTotal = ee.Number(

  nativeSum(population2026)
    .get('population_2026')

);

var totalInside = ee.Number(

  populationCalibrationTable.aggregate_sum(
    'population_inside_original_AOI'
  )

);

var totalError = calibratedRegionalTotal
  .subtract(NBS_TARGET)
  .abs();

var pixelArea = ee.Image.pixelArea()
  .reproject(populationGrid);

var populationAreaQA = nativeSum(

  regionFraction.multiply(pixelArea)
    .rename('total_area')

    .addBands(

      regionFraction.multiply(pixelArea)
        .multiply(ghslValid)
        .rename('valid_area')

    )

);

var validAreaPct = ee.Number(
  populationAreaQA.get('valid_area')
).divide(
  ee.Number(populationAreaQA.get('total_area'))
).multiply(100);

print(

  '06A.5 | Regional calibration QA',

  ee.Dictionary({

    official_NBS_2026: NBS_TARGET,

    calibrated_population:
      calibratedRegionalTotal,

    inside_original_flood_AOI:
      totalInside,

    outside_original_flood_AOI:
      calibratedRegionalTotal.subtract(totalInside),

    GHSL_valid_area_pct: validAreaPct,

    population_balance_error: totalError,

    failed_council_QA:
      populationCalibrationTable.filter(
        ee.Filter.neq('qa_status', 'PASS')
      ).size(),

    qa_status: ee.Algorithms.If(

      totalError.lte(5)
        .and(validAreaPct.gte(99.9))
        .and(
          populationCalibrationTable.filter(
            ee.Filter.neq('qa_status', 'PASS')
          ).size().eq(0)
        ),

      'PASS',

      'CHECK'

    )

  })

);


// ====================================================
// 17 | VISUALIZATION
// ====================================================

var populationFinal = population2026.updateMask(
  regionFraction.gt(0)
);

Map.addLayer(

  populationFinal,

  {
    min: 0,
    max: 300,
    palette: [
      'FFFFFF',
      'FFFFB2',
      'FECC5C',
      'FD8D3C',
      'F03B20',
      'BD0026'
    ]
  },

  'NBS-calibrated population 2026'

);

print(

  '06A.5 | Scientific limitation',

  'NBS-constrained GHSL spatial population model; ' +
  'not independently validated household counts.'

);


// ====================================================
// PHASE 06A.6 | CALIBRATED POPULATION EXPOSURE
// ====================================================

// 18 | FLOOD CLASSIFICATION INPUTS

var exposureMaps = [

  {
    date: '2026-12-15',
    sensor: 'SAR',
    source_resolution: 10,
    id: 'projects/agriculture-506414/assets/DFW_SAR_CANDIDATE_SCREENING_20261215'
  },

  {
    date: '2026-12-20',
    sensor: 'Optical',
    source_resolution: 20,
    id: 'projects/agriculture-506414/assets/DFW_20261220_OPTICAL_WATER_CANDIDATES'
  },

  {
    date: '2026-12-22',
    sensor: 'SAR',
    source_resolution: 10,
    id: 'projects/agriculture-506414/assets/DFW_SAR_SCREENING_20261222_V2'
  }

];


// ====================================================
// 19 | COUNCIL CALIBRATION FACTOR GRID
// ====================================================

var factorValues = ee.List(

  populationSpecs.map(function(spec) {

    return ee.Number(spec.target).divide(

      ee.Number(rawTotals.get(spec.band))

    );

  })

);

var factorGrid = councilGrid.remap({

  from: [1, 2, 3, 4, 5],

  to: factorValues,

  defaultValue: 0

})

.toDouble()

.rename('calibration_factor')

.reproject(fineGrid);

var nbsRegionMask = councilGrid.gt(0);

var commonAOIMask = nbsRegionMask.and(
  originalAOIMask.eq(1)
);

var outsideOriginalMask = nbsRegionMask.and(
  originalAOIMask.eq(0)
);


// ====================================================
// 20 | CLASSIFICATION DEFINITIONS
// ====================================================

var exposureKeys = [

  'no_observation',

  'no_detected_evidence',

  'candidate',

  'uncertain',

  'persistent_water',

  'invalid_class',

  'outside_original_AOI'

];

function aggregateExposure(image) {

  return image.toDouble()

    .setDefaultProjection(fineGrid)

    .reduceResolution({

      reducer: ee.Reducer.mean(),

      maxPixels: 1024,

      bestEffort: false

    })

    .reproject(populationGrid);

}


// ====================================================
// 21 | DATE-SPECIFIC EXPOSURE FUNCTION
// ====================================================

function calibratedExposure(mapInfo) {

  var source = ee.Image(mapInfo.id)
    .select([0]);

  // Nearest-neighbour sampling of categorical data.
  // Native optical resolution remains 20 m.

  var prediction = source

    .toInt16()

    .unmask(-9999, false)

    .reproject(fineGrid);

 // ====================================================
// CORRECTED | EXHAUSTIVE CLASS PARTITION
// ====================================================

// Fully unmasked background on processing grid.

var zeroBase = ee.Image.constant(0)

  .toByte()

  .setDefaultProjection(fineGrid)

  .reproject(fineGrid);


// Construct the five recognized classification masks.

var knownMasks = [0, 1, 2, 3, 4].map(

  function(classCode) {

    return zeroBase

      .where(prediction.eq(classCode), 1)

      .and(commonAOIMask)

      .rename('class_' + classCode);

  }

);


// Count recognized class assignments.

var knownClassCount = ee.Image.cat(knownMasks)

  .reduce(ee.Reducer.sum())

  .rename('known_class_count');


// Explicitly retain all unresolved pixels.

var unresolvedMask = commonAOIMask

  .and(knownClassCount.eq(0))

  .rename('invalid_class');


// Complete, mutually exclusive partition.

var classMasks = ee.Image.cat(

  knownMasks.concat([

    unresolvedMask,

    outsideOriginalMask

  ])

)

.rename(exposureKeys)

.toDouble()

.setDefaultProjection(fineGrid);


  // Fractional class areas.

  var areaFractions = aggregateExposure(
    classMasks
  );


  // Apply the council-specific population factors
  // before aggregation to the native GHSL grid.

  var populationWeights = aggregateExposure(

    classMasks.multiply(factorGrid)

  );


  // Convert weighted fractions into population.

  var populationBands = populationWeights

    .multiply(ghslCount)

    .rename(

      exposureKeys.map(function(key) {

        return 'p_' + key;

      })

    );


  // Calculate class areas.

  var areaBands = areaFractions

    .multiply(

      ee.Image.pixelArea()
        .reproject(populationGrid)

    )

    .rename(

      exposureKeys.map(function(key) {

        return 'a_' + key;

      })

    );


  // Native-grid area and population statistics.

  var stats = nativeSum(

    populationBands.addBands(areaBands)

  );

  function p(key) {

    return ee.Number(stats.get('p_' + key));

  }

  function a(key) {

    return ee.Number(stats.get('a_' + key));

  }


  // ==================================================
  // 22 | POPULATION AND AREA BALANCE
  // ==================================================

  var populationTotal = ee.Number(

    ee.List(

      exposureKeys.map(function(key) {

        return p(key);

      })

    ).reduce(ee.Reducer.sum())

  );

  var areaTotal = ee.Number(

    ee.List(

      exposureKeys.map(function(key) {

        return a(key);

      })

    ).reduce(ee.Reducer.sum())

  );

  var observedPopulation = p('no_detected_evidence')

    .add(p('candidate'))

    .add(p('uncertain'))

    .add(p('persistent_water'));

  var observedArea = a('no_detected_evidence')

    .add(a('candidate'))

    .add(a('uncertain'))

    .add(a('persistent_water'));

  var unobservedPopulation = p('no_observation')

    .add(p('invalid_class'))

    .add(p('outside_original_AOI'));

  var populationError = populationTotal

    .subtract(NBS_TARGET)

    .abs();

  var areaError = areaTotal

    .subtract(

      ee.Number(
        populationAreaQA.get('total_area')
      )

    )

    .abs()

    .divide(1e6);

  var outsideError = p('outside_original_AOI')

    .subtract(

      calibratedRegionalTotal.subtract(
        totalInside
      )

    )

    .abs();

  var qa = populationError.lte(5)

    .and(areaError.lte(0.1))

    .and(outsideError.lte(5));


  // ==================================================
  // 23 | FINAL DATE-SPECIFIC RESULT
  // ==================================================

  return ee.Feature(null, {

    date_EAT: mapInfo.date,

    sensor: mapInfo.sensor,

    native_source_resolution_m:
      mapInfo.source_resolution,

    processing_grid_m: 10,

    population_grid_m: 100,

    population_model:
      'NBS 2026 council-calibrated GHSL 2025',

    population_region: populationTotal,

    population_observed: observedPopulation,

    population_observation_coverage_pct:

      observedPopulation
        .divide(populationTotal)
        .multiply(100),

    area_observation_coverage_pct:

      observedArea
        .divide(areaTotal)
        .multiply(100),

    population_candidate_overlap:
      p('candidate'),

    candidate_overlap_km2:
      a('candidate').divide(1e6),

    population_uncertain_context:
      p('uncertain'),

    uncertain_context_km2:
      a('uncertain').divide(1e6),

    population_no_detected_evidence:
      p('no_detected_evidence'),

    population_persistent_waterlike:
      p('persistent_water'),

    population_no_observation:
      unobservedPopulation,

    population_no_observation_within_AOI:
      p('no_observation'),

    population_invalid_class:
      p('invalid_class'),

    population_outside_original_AOI:
      p('outside_original_AOI'),

    invalid_class_km2:
      a('invalid_class').divide(1e6),

    mapped_region_km2:
      areaTotal.divide(1e6),

    population_balance_error:
      populationError,

    area_balance_error_km2:
      areaError,

    outside_AOI_balance_error:
      outsideError,

    candidate_validation:
      'PENDING_INDEPENDENT_VALIDATION',

    qa_status: ee.Algorithms.If(
      qa, 'PASS', 'CHECK'
    )

  });

}


// ====================================================
// 24 | RUN ALL THREE DATES
// ====================================================

var calibratedExposureResults = ee.FeatureCollection(

  exposureMaps.map(calibratedExposure)

);

print(

  '06A.6 | Calibrated population exposure results',

  calibratedExposureResults

);

print(

  '06A.6 | Scientific limitation',

  'Population overlapping candidate pixels is not ' +
  'a confirmed flood-affected population. ' +
  'Do not sum estimates across dates.'

);

// ====================================================
// PHASE 06A.7 | FINAL SPATIAL CONSISTENCY AUDIT
// ====================================================

var auditCommonGeometry = AOI.intersection(
  nbsDarGeometry, 30
);

var auditRegion = AOI.union(
  nbsDarGeometry, 30
)

.bounds(100)

.buffer(300, 100);


// ====================================================
// 25 | SPATIAL CONSISTENCY FUNCTION
// ====================================================

function spatialConsistencyAudit(mapInfo) {

  var source = ee.Image(mapInfo.id)
    .select([0]);

  var nativeGrid = source.projection();


  // Candidate pixels at original source resolution.

  var nativeCandidate = ee.Image.constant(0)

    .toByte()

    .setDefaultProjection(nativeGrid)

    .where(source.eq(2), 1)

    .reproject(nativeGrid);

  var nativeAreaImage = nativeCandidate

    .multiply(

      ee.Image.pixelArea()
        .reproject(nativeGrid)

    )

    .rename('candidate_m2');


  // Native candidate area in a given geometry.

  function nativeCandidateArea(geometry) {

    return ee.Number(

      nativeAreaImage.reduceRegion({

        reducer: ee.Reducer.sum(),

        geometry: geometry,

        crs: nativeGrid,

        maxPixels: 1e9,

        tileScale: 4

      }).get('candidate_m2')

    ).divide(1e6);

  }

  var nativeOriginal = nativeCandidateArea(AOI);

  var nativeCommon = nativeCandidateArea(
    auditCommonGeometry
  );

  var boundaryExcluded = nativeOriginal
    .subtract(nativeCommon);


  // Candidate pixels on the common processing grid.

  var finePrediction = source

    .toInt16()

    .unmask(-9999, false)

    .reproject(fineGrid);

  var fineCandidate = ee.Image.constant(0)

    .toByte()

    .setDefaultProjection(fineGrid)

    .where(finePrediction.eq(2), 1)

    .reproject(fineGrid);

  var fineMasks = ee.Image.cat([

    fineCandidate.and(
      originalAOIMask.eq(1)
    ).rename('original'),

    fineCandidate.and(
      commonAOIMask
    ).rename('common')

  ]);

  var fineAreas = aggregateExposure(fineMasks)

    .multiply(

      ee.Image.pixelArea()
        .reproject(populationGrid)

    );

  var fineStats = fineAreas.reduceRegion({

    reducer: ee.Reducer.sum(),

    geometry: auditRegion,

    crs: populationGrid,

    maxPixels: 1e9,

    tileScale: 4

  });

  var fineOriginal = ee.Number(

    fineStats.get('original')

  ).divide(1e6);

  var fineCommon = ee.Number(

    fineStats.get('common')

  ).divide(1e6);


  // Compare effects.

  var reprojectionDifference = fineCommon
    .subtract(nativeCommon);

  var relativeDifference = reprojectionDifference

    .divide(nativeCommon.max(0.000001))

    .multiply(100);

  var tolerance = nativeCommon
    .multiply(0.05)
    .max(0.005);

  var qa = reprojectionDifference
    .abs()
    .lte(tolerance);


  // Audit output.

  return ee.Feature(null, {

    date_EAT: mapInfo.date,

    sensor: mapInfo.sensor,

    native_original_AOI_km2:
      nativeOriginal,

    native_common_AOI_km2:
      nativeCommon,

    native_boundary_excluded_km2:
      boundaryExcluded,

    processing_original_AOI_km2:
      fineOriginal,

    processing_common_AOI_km2:
      fineCommon,

    reprojection_difference_km2:
      reprojectionDifference,

    reprojection_difference_pct:
      relativeDifference,

    qa_tolerance_km2:
      tolerance,

    qa_status: ee.Algorithms.If(
      qa, 'PASS', 'REVIEW'
    )

  });

}


// ====================================================
// 26 | RUN FINAL AUDIT
// ====================================================

var spatialAuditResults = ee.FeatureCollection(

  exposureMaps.map(spatialConsistencyAudit)

);

print(

  '06A.7 | Final spatial consistency audit',

  spatialAuditResults

);

// ====================================================
// PHASE 06A.8 | FINAL PRODUCT EXPORTS
// ====================================================

var EXPORT_FINAL_PRODUCTS = true;

var exportFolder = 'DAR_FLOODWATCH_PHASE_06';

var assetRoot = 'projects/agriculture-506414/assets/';


// ====================================================
// 27 | FINAL EXPORT QUALITY GATE
// ====================================================

var failedQA = populationCalibrationTable

  .filter(ee.Filter.neq('qa_status', 'PASS'))

  .size()

  .add(

    calibratedExposureResults

      .filter(ee.Filter.neq('qa_status', 'PASS'))

      .size()

  )

  .add(

    spatialAuditResults

      .filter(ee.Filter.neq('qa_status', 'PASS'))

      .size()

  )

  .getInfo();

print('06A.8 | Failed QA records', failedQA);

if (failedQA !== 0) {

  throw new Error(
    'STOP: Final product quality assurance failed.'
  );

}


// ====================================================
// 28 | ATTACH CALIBRATION PARAMETERS TO COUNCILS
// ====================================================

var finalCouncils = calibrationCouncils.map(

  function(feature) {

    var calibrationRecord = ee.Feature(

      populationCalibrationTable.filter(

        ee.Filter.eq(

          'council_name',

          feature.get('council_name')

        )

      ).first()

    );

    return feature.set(

      calibrationRecord.toDictionary()

    );

  }

);

var populationGridInfo =
  populationGrid.getInfo();


// ====================================================
// 29 | EXPORT FINAL PRODUCTS
// ====================================================

if (EXPORT_FINAL_PRODUCTS) {

  // EXPORT 01 | Population exposure results

  Export.table.toDrive({

    collection: calibratedExposureResults,

    description: 'DFW_06A_CALIBRATED_EXPOSURE',

    folder: exportFolder,

    fileNamePrefix: 'DFW_06A_CALIBRATED_EXPOSURE',

    fileFormat: 'CSV'

  });


  // EXPORT 02 | Population calibration statistics

  Export.table.toDrive({

    collection: populationCalibrationTable,

    description: 'DFW_06A_COUNCIL_CALIBRATION',

    folder: exportFolder,

    fileNamePrefix: 'DFW_06A_COUNCIL_CALIBRATION',

    fileFormat: 'CSV'

  });


  // EXPORT 03 | Final spatial QA

  Export.table.toDrive({

    collection: spatialAuditResults,

    description: 'DFW_06A_SPATIAL_QA',

    folder: exportFolder,

    fileNamePrefix: 'DFW_06A_SPATIAL_QA',

    fileFormat: 'CSV'

  });


  // EXPORT 04 | Calibrated population raster

  Export.image.toAsset({

    image: populationFinal.toDouble().set({

      product: 'NBS-calibrated population model',

      population_year: 2026,

      GHSL_source_year: 2025,

      population_unit: 'persons per native 100m cell',

      regional_control_total: 6003954,

      validation_status:
        'Council totals calibrated; pixel-level unvalidated'

    }),

    description: 'DFW_NBS2026_POPULATION_100M',

    assetId: assetRoot +
      'DFW_NBS2026_POPULATION_100M',

    region: calibrationRegion,

 crs: populationGrid.wkt().getInfo(),

    crsTransform: populationGridInfo.transform,

    pyramidingPolicy: {
      '.default': 'mean'
    },

    maxPixels: 1e10

  });


  // EXPORT 05 | Council boundaries and calibration

  Export.table.toAsset({

    collection: finalCouncils,

    description: 'DFW_NBS2022_COUNCILS_CALIBRATED_2026',

    assetId: assetRoot +
      'DFW_NBS2022_COUNCILS_CALIBRATED_2026'

  });


  // EXPORT 06 | Dar es Salaam ward boundaries

  Export.table.toAsset({

    collection: darWards,

    description: 'DFW_NBS2022_WARDS_DAR',

    assetId: assetRoot +
      'DFW_NBS2022_WARDS_DAR'

  });

}

print(

  '06A.8 | Final status',

  'TECHNICAL QA PASS — Final export tasks prepared.'

);

// ====================================================
// END OF PHASE 06A
// ====================================================
// ============================================================================
// END OF PHASE 06A
// ============================================================================

// ====================================================
// DAR FLOODWATCH
// PHASE 06B.1 | BUILDING FOOTPRINT INVENTORY
// ====================================================

// 01 | PROJECT CONFIGURATION

var CONFIG = {

  MIN_CONFIDENCE: 0.75,

  EXPORT_PRODUCTS: false,

  FOLDER: 'DAR_FLOODWATCH_PHASE_06'

};


// ====================================================
// 02 | ADMINISTRATIVE BOUNDARIES
// ====================================================

var councils = ee.FeatureCollection(

  'projects/agriculture-506414/assets/DFW_NBS2022_COUNCILS_CALIBRATED_2026'

);

var wards = ee.FeatureCollection(

  'projects/agriculture-506414/assets/DFW_NBS2022_WARDS_DAR'

);

var AOI = councils.geometry(30);

print('06B.1 | Council count', councils.size());

print('06B.1 | Ward count', wards.size());


// ====================================================
// 03 | OPEN BUILDINGS V3
// ====================================================

var buildings = ee.FeatureCollection(

  'GOOGLE/Research/open-buildings/v3/polygons'

)

.filterBounds(AOI)

.filter(ee.Filter.notNull([

  'confidence',

  'area_in_meters'

]))

.filter(ee.Filter.gt('area_in_meters', 0));

print(

  '06B.1 | Building attribute sample',

  buildings.limit(5)

);


// ====================================================
// 04 | BUILDING CENTROID INVENTORY
// ====================================================

// Assign each detection according to its centroid.
// This avoids counting buildings merely touching
// the outer administrative boundary.

var buildingPoints = buildings.map(

  function(feature) {

    var confidence = ee.Number(
      feature.get('confidence')
    );

    var confidenceClass = ee.Algorithms.If(

      confidence.gte(0.75),

      'HIGH_075_100',

      ee.Algorithms.If(

        confidence.gte(0.70),

        'MEDIUM_070_075',

        'LOW_065_070'

      )

    );

    return ee.Feature(

      feature.geometry().centroid(1),

      {

        building_id: feature.id(),

        confidence: confidence,

        confidence_class: confidenceClass,

        footprint_area_m2:
          feature.get('area_in_meters')

      }

    );

  }

).filterBounds(AOI);


// ====================================================
// 05 | RESOURCE-OPTIMIZED BUILDING INVENTORY
// ====================================================

var selectedBuildings = buildingPoints.filter(

  ee.Filter.gte(

    'confidence',

    CONFIG.MIN_CONFIDENCE

  )

);


// Export reusable building centroid dataset.

Export.table.toAsset({

  collection: buildingPoints,

  description: 'DFW_06B_BUILDING_CENTROIDS_V3',

  assetId:
    'projects/agriculture-506414/assets/DFW_06B_BUILDING_CENTROIDS_V3'

});


print(

  '06B.1 | Processing mode',

  'BATCH EXPORT — Building centroid inventory'

);


// ====================================================
// 06 | BUILDING INPUT QA
// ====================================================

print(

  '06B.1 | Project configuration',

  CONFIG

);

print(

  '06B.1 | Selected building sample',

  selectedBuildings.limit(5)

);

print(

  '06B.1 | Scientific limitation',

  'Open Buildings V3 is a historical building ' +
  'detection dataset, not a verified 2026 inventory.'

);


// ====================================================
// 07 | MAP VISUALIZATION
// ====================================================

Map.centerObject(AOI, 10);

Map.addLayer(

  councils.style({

    color: '00FFFF',

    fillColor: '00000000',

    width: 2

  }),

  {},

  'Council boundaries'

);

Map.addLayer(

  wards.style({

    color: 'FFFFFF',

    fillColor: '00000000',

    width: 1

  }),

  {},

  'Ward boundaries',

  false

);

var buildingsView = ui.Map.FeatureViewLayer(

  'GOOGLE/Research/open-buildings/v3/polygons_FeatureView'

);

buildingsView.setName('Open Buildings V3');

buildingsView.setShown(false);

Map.layers().add(buildingsView);


// ====================================================
// END OF PHASE 06B.1
// ====================================================