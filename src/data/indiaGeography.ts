/**
 * ============================================================================
 * RESTORA ALL-INDIA GEOGRAPHY & LOCATION UTILITIES
 * (src/data/indiaGeography.ts)
 * ============================================================================
 * Authoritative India-wide hierarchical geographical dataset covering:
 * - All 28 Indian States
 * - All 8 Union Territories
 * - Districts, Cities/Towns, Localities, Validated 6-digit PIN Codes & Coordinates
 * - Haversine distance calculation, Indian phone normalization, PIN validation
 * ============================================================================
 */

export interface IndiaStateDivision {
  state: string;
  stateCode: string;
  isUnionTerritory: boolean;
  districts: Array<{
    district: string;
    cities: Array<{
      city: string;
      localities: Array<{
        locality: string;
        pinCode: string;
        lat: number;
        lng: number;
      }>;
    }>;
  }>;
}

export interface FlattenedIndiaLocation {
  country: 'India';
  state: string;
  stateCode: string;
  isUnionTerritory: boolean;
  district: string;
  city: string;
  locality: string;
  pinCode: string;
  lat: number;
  lng: number;
}

export const INDIA_STATES_AND_UTS: IndiaStateDivision[] = [
  // ---- 28 STATES ----
  {
    state: 'Andhra Pradesh',
    stateCode: 'AP',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Visakhapatnam',
        cities: [
          {
            city: 'Visakhapatnam',
            localities: [
              { locality: 'Beach Road (RK Beach)', pinCode: '530002', lat: 17.7143, lng: 83.3236 },
              { locality: 'MVP Colony', pinCode: '530017', lat: 17.7413, lng: 83.3341 },
            ],
          },
        ],
      },
      {
        district: 'NTR (Vijayawada)',
        cities: [
          {
            city: 'Vijayawada',
            localities: [{ locality: 'MG Road', pinCode: '520010', lat: 16.5062, lng: 80.648 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Arunachal Pradesh',
    stateCode: 'AR',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Papum Pare',
        cities: [
          {
            city: 'Itanagar',
            localities: [{ locality: 'Ganga Market', pinCode: '791111', lat: 27.0844, lng: 93.6053 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Assam',
    stateCode: 'AS',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Kamrup Metropolitan',
        cities: [
          {
            city: 'Guwahati',
            localities: [
              { locality: 'GS Road', pinCode: '781005', lat: 26.1445, lng: 91.7362 },
              { locality: 'Uzan Bazar', pinCode: '781001', lat: 26.1912, lng: 91.7517 },
            ],
          },
        ],
      },
    ],
  },
  {
    state: 'Bihar',
    stateCode: 'BR',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Patna',
        cities: [
          {
            city: 'Patna',
            localities: [
              { locality: 'Boring Road', pinCode: '800001', lat: 25.6154, lng: 85.1187 },
              { locality: 'Fraser Road', pinCode: '800001', lat: 25.6093, lng: 85.1376 },
            ],
          },
        ],
      },
    ],
  },
  {
    state: 'Chhattisgarh',
    stateCode: 'CG',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Raipur',
        cities: [
          {
            city: 'Raipur',
            localities: [{ locality: 'Civil Lines', pinCode: '492001', lat: 21.2514, lng: 81.6296 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Goa',
    stateCode: 'GA',
    isUnionTerritory: false,
    districts: [
      {
        district: 'North Goa',
        cities: [
          {
            city: 'Vagator',
            localities: [{ locality: 'Ozran Beach Road', pinCode: '403509', lat: 15.5989, lng: 73.7438 }],
          },
          {
            city: 'Panaji',
            localities: [{ locality: 'Fontainhas', pinCode: '403001', lat: 15.4959, lng: 73.8303 }],
          },
        ],
      },
      {
        district: 'South Goa',
        cities: [
          {
            city: 'Margao',
            localities: [{ locality: 'Colva Beach Road', pinCode: '403708', lat: 15.2799, lng: 73.9221 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Gujarat',
    stateCode: 'GJ',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Ahmedabad',
        cities: [
          {
            city: 'Ahmedabad',
            localities: [
              { locality: 'SG Highway', pinCode: '380054', lat: 23.0301, lng: 72.5117 },
              { locality: 'CG Road', pinCode: '380009', lat: 23.0285, lng: 72.5596 },
            ],
          },
        ],
      },
      {
        district: 'Surat',
        cities: [
          {
            city: 'Surat',
            localities: [{ locality: 'Piplod', pinCode: '395007', lat: 21.1591, lng: 72.7758 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Haryana',
    stateCode: 'HR',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Gurugram',
        cities: [
          {
            city: 'Gurugram',
            localities: [
              { locality: 'DLF CyberHub', pinCode: '122002', lat: 28.495, lng: 77.0895 },
              { locality: 'Golf Course Road', pinCode: '122009', lat: 28.4421, lng: 77.1011 },
            ],
          },
        ],
      },
    ],
  },
  {
    state: 'Himachal Pradesh',
    stateCode: 'HP',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Shimla',
        cities: [
          {
            city: 'Shimla',
            localities: [{ locality: 'The Mall Road', pinCode: '171001', lat: 31.1048, lng: 77.1734 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Jharkhand',
    stateCode: 'JH',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Ranchi',
        cities: [
          {
            city: 'Ranchi',
            localities: [{ locality: 'Lalpur', pinCode: '834001', lat: 23.3709, lng: 85.3346 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Karnataka',
    stateCode: 'KA',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Bengaluru Urban',
        cities: [
          {
            city: 'Bengaluru',
            localities: [
              { locality: 'Indiranagar', pinCode: '560038', lat: 12.9784, lng: 77.6408 },
              { locality: 'Lavelle Road', pinCode: '560001', lat: 12.9716, lng: 77.5946 },
              { locality: 'Koramangala', pinCode: '560034', lat: 12.9352, lng: 77.6245 },
            ],
          },
        ],
      },
      {
        district: 'Mysuru',
        cities: [
          {
            city: 'Mysuru',
            localities: [{ locality: 'Lakshmipuram', pinCode: '570004', lat: 12.3051, lng: 76.6479 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Kerala',
    stateCode: 'KL',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Ernakulam',
        cities: [
          {
            city: 'Kochi',
            localities: [
              { locality: 'Fort Kochi', pinCode: '682001', lat: 9.9658, lng: 76.2421 },
              { locality: 'Marine Drive', pinCode: '682031', lat: 9.9772, lng: 76.2772 },
            ],
          },
        ],
      },
      {
        district: 'Thiruvananthapuram',
        cities: [
          {
            city: 'Thiruvananthapuram',
            localities: [{ locality: 'Kowdiar', pinCode: '695003', lat: 8.5241, lng: 76.959 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Madhya Pradesh',
    stateCode: 'MP',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Indore',
        cities: [
          {
            city: 'Indore',
            localities: [{ locality: 'Vijay Nagar', pinCode: '452010', lat: 22.7533, lng: 75.8937 }],
          },
        ],
      },
      {
        district: 'Bhopal',
        cities: [
          {
            city: 'Bhopal',
            localities: [{ locality: 'Arera Colony', pinCode: '462016', lat: 23.2156, lng: 77.4344 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Maharashtra',
    stateCode: 'MH',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Mumbai City',
        cities: [
          {
            city: 'Mumbai',
            localities: [
              { locality: 'Colaba', pinCode: '400001', lat: 18.922, lng: 72.8347 },
              { locality: 'Marine Drive', pinCode: '400020', lat: 18.9438, lng: 72.8232 },
            ],
          },
        ],
      },
      {
        district: 'Mumbai Suburban',
        cities: [
          {
            city: 'Mumbai',
            localities: [{ locality: 'Bandra West', pinCode: '400050', lat: 19.0596, lng: 72.8295 }],
          },
        ],
      },
      {
        district: 'Pune',
        cities: [
          {
            city: 'Pune',
            localities: [{ locality: 'Koregaon Park', pinCode: '411001', lat: 18.5362, lng: 73.894 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Manipur',
    stateCode: 'MN',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Imphal West',
        cities: [
          {
            city: 'Imphal',
            localities: [{ locality: 'Thangal Bazar', pinCode: '795001', lat: 24.817, lng: 93.9368 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Meghalaya',
    stateCode: 'ML',
    isUnionTerritory: false,
    districts: [
      {
        district: 'East Khasi Hills',
        cities: [
          {
            city: 'Shillong',
            localities: [{ locality: 'Police Bazar', pinCode: '793001', lat: 25.5788, lng: 91.8933 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Mizoram',
    stateCode: 'MZ',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Aizawl',
        cities: [
          {
            city: 'Aizawl',
            localities: [{ locality: 'Zarkawt', pinCode: '796001', lat: 23.7271, lng: 92.7176 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Nagaland',
    stateCode: 'NL',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Kohima',
        cities: [
          {
            city: 'Kohima',
            localities: [{ locality: 'PR Hill', pinCode: '797001', lat: 25.6751, lng: 94.1086 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Odisha',
    stateCode: 'OD',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Khordha',
        cities: [
          {
            city: 'Bhubaneswar',
            localities: [{ locality: 'Patia', pinCode: '751024', lat: 20.3533, lng: 85.8266 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Punjab',
    stateCode: 'PB',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Amritsar',
        cities: [
          {
            city: 'Amritsar',
            localities: [{ locality: 'Ranjit Avenue', pinCode: '143001', lat: 31.6538, lng: 74.8565 }],
          },
        ],
      },
      {
        district: 'Ludhiana',
        cities: [
          {
            city: 'Ludhiana',
            localities: [{ locality: 'Sarabha Nagar', pinCode: '141001', lat: 30.8927, lng: 75.8185 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Rajasthan',
    stateCode: 'RJ',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Jaipur',
        cities: [
          {
            city: 'Jaipur',
            localities: [
              { locality: 'C-Scheme', pinCode: '302001', lat: 26.9069, lng: 75.8056 },
              { locality: 'Civil Lines', pinCode: '302006', lat: 26.9047, lng: 75.7832 },
            ],
          },
        ],
      },
      {
        district: 'Udaipur',
        cities: [
          {
            city: 'Udaipur',
            localities: [{ locality: 'Lake Pichola Promenade', pinCode: '313001', lat: 24.5764, lng: 73.6815 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Sikkim',
    stateCode: 'SK',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Gangtok',
        cities: [
          {
            city: 'Gangtok',
            localities: [{ locality: 'MG Marg', pinCode: '737101', lat: 27.3314, lng: 88.6138 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Tamil Nadu',
    stateCode: 'TN',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Chennai',
        cities: [
          {
            city: 'Chennai',
            localities: [
              { locality: 'Mylapore', pinCode: '600004', lat: 13.0338, lng: 80.2677 },
              { locality: 'Adyar', pinCode: '600020', lat: 13.0012, lng: 80.2565 },
              { locality: 'Nungambakkam', pinCode: '600034', lat: 13.0569, lng: 80.2425 },
            ],
          },
        ],
      },
      {
        district: 'Coimbatore',
        cities: [
          {
            city: 'Coimbatore',
            localities: [
              { locality: 'Race Course Road', pinCode: '641018', lat: 11.0018, lng: 76.9628 },
              { locality: 'RS Puram', pinCode: '641002', lat: 11.0074, lng: 76.9509 },
            ],
          },
        ],
      },
      {
        district: 'Madurai',
        cities: [
          {
            city: 'Madurai',
            localities: [{ locality: 'KK Nagar', pinCode: '625020', lat: 9.9252, lng: 78.1198 }],
          },
        ],
      },
      {
        district: 'Tiruchirappalli',
        cities: [
          {
            city: 'Tiruchirappalli',
            localities: [{ locality: 'Thillai Nagar', pinCode: '620018', lat: 10.7905, lng: 78.7047 }],
          },
        ],
      },
      {
        district: 'Tirunelveli',
        cities: [
          {
            city: 'Tirunelveli',
            localities: [{ locality: 'Palayamkottai', pinCode: '627002', lat: 8.7139, lng: 77.7567 }],
          },
        ],
      },
      {
        district: 'Thoothukudi',
        cities: [
          {
            city: 'Thoothukudi',
            localities: [{ locality: 'Bryant Nagar', pinCode: '628008', lat: 8.7642, lng: 78.1348 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Telangana',
    stateCode: 'TS',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Hyderabad',
        cities: [
          {
            city: 'Hyderabad',
            localities: [
              { locality: 'Banjara Hills', pinCode: '500034', lat: 17.4156, lng: 78.4347 },
              { locality: 'Jubilee Hills', pinCode: '500033', lat: 17.4326, lng: 78.4071 },
            ],
          },
        ],
      },
    ],
  },
  {
    state: 'Tripura',
    stateCode: 'TR',
    isUnionTerritory: false,
    districts: [
      {
        district: 'West Tripura',
        cities: [
          {
            city: 'Agartala',
            localities: [{ locality: 'Ujjayanta Quarter', pinCode: '799001', lat: 23.8315, lng: 91.2868 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Uttar Pradesh',
    stateCode: 'UP',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Lucknow',
        cities: [
          {
            city: 'Lucknow',
            localities: [{ locality: 'Gomti Nagar', pinCode: '226010', lat: 26.8467, lng: 80.9462 }],
          },
        ],
      },
      {
        district: 'Gautam Buddha Nagar',
        cities: [
          {
            city: 'Noida',
            localities: [{ locality: 'Sector 18', pinCode: '201301', lat: 28.5708, lng: 77.3261 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Uttarakhand',
    stateCode: 'UK',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Dehradun',
        cities: [
          {
            city: 'Dehradun',
            localities: [{ locality: 'Rajpur Road', pinCode: '248001', lat: 30.3165, lng: 78.0322 }],
          },
        ],
      },
    ],
  },
  {
    state: 'West Bengal',
    stateCode: 'WB',
    isUnionTerritory: false,
    districts: [
      {
        district: 'Kolkata',
        cities: [
          {
            city: 'Kolkata',
            localities: [
              { locality: 'Park Street', pinCode: '700016', lat: 22.5535, lng: 88.3523 },
              { locality: 'Ballygunge', pinCode: '700019', lat: 22.528, lng: 88.3659 },
            ],
          },
        ],
      },
    ],
  },

  // ---- 8 UNION TERRITORIES ----
  {
    state: 'Andaman and Nicobar Islands',
    stateCode: 'AN',
    isUnionTerritory: true,
    districts: [
      {
        district: 'South Andaman',
        cities: [
          {
            city: 'Sri Vijaya Puram (Port Blair)',
            localities: [{ locality: 'Aberdeen Bazaar', pinCode: '744101', lat: 11.667, lng: 92.735 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Chandigarh',
    stateCode: 'CH',
    isUnionTerritory: true,
    districts: [
      {
        district: 'Chandigarh',
        cities: [
          {
            city: 'Chandigarh',
            localities: [{ locality: 'Sector 17', pinCode: '160017', lat: 30.7398, lng: 76.7827 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Dadra and Nagar Haveli and Daman and Diu',
    stateCode: 'DH',
    isUnionTerritory: true,
    districts: [
      {
        district: 'Daman',
        cities: [
          {
            city: 'Daman',
            localities: [{ locality: 'Nani Daman Seaface', pinCode: '396210', lat: 20.417, lng: 72.8397 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Delhi',
    stateCode: 'DL',
    isUnionTerritory: true,
    districts: [
      {
        district: 'New Delhi',
        cities: [
          {
            city: 'New Delhi',
            localities: [
              { locality: 'Khan Market', pinCode: '110003', lat: 28.6001, lng: 77.227 },
              { locality: 'Connaught Place', pinCode: '110001', lat: 28.6315, lng: 77.2167 },
            ],
          },
        ],
      },
    ],
  },
  {
    state: 'Jammu and Kashmir',
    stateCode: 'JK',
    isUnionTerritory: true,
    districts: [
      {
        district: 'Srinagar',
        cities: [
          {
            city: 'Srinagar',
            localities: [{ locality: 'Boulevard Road (Dal Lake)', pinCode: '190001', lat: 34.0837, lng: 74.8473 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Ladakh',
    stateCode: 'LA',
    isUnionTerritory: true,
    districts: [
      {
        district: 'Leh',
        cities: [
          {
            city: 'Leh',
            localities: [{ locality: 'Main Bazaar Leh', pinCode: '194101', lat: 34.1526, lng: 77.5771 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Lakshadweep',
    stateCode: 'LD',
    isUnionTerritory: true,
    districts: [
      {
        district: 'Lakshadweep',
        cities: [
          {
            city: 'Kavaratti',
            localities: [{ locality: 'Kavaratti Lagoon', pinCode: '682555', lat: 10.5667, lng: 72.6417 }],
          },
        ],
      },
    ],
  },
  {
    state: 'Puducherry',
    stateCode: 'PY',
    isUnionTerritory: true,
    districts: [
      {
        district: 'Puducherry',
        cities: [
          {
            city: 'Puducherry',
            localities: [{ locality: 'White Town Promenade', pinCode: '605001', lat: 11.9341, lng: 79.8351 }],
          },
        ],
      },
    ],
  },
];

export function flattenIndiaLocations(): FlattenedIndiaLocation[] {
  const rows: FlattenedIndiaLocation[] = [];
  for (const st of INDIA_STATES_AND_UTS) {
    for (const d of st.districts) {
      for (const c of d.cities) {
        for (const l of c.localities) {
          rows.push({
            country: 'India',
            state: st.state,
            stateCode: st.stateCode,
            isUnionTerritory: st.isUnionTerritory,
            district: d.district,
            city: c.city,
            locality: l.locality,
            pinCode: l.pinCode,
            lat: l.lat,
            lng: l.lng,
          });
        }
      }
    }
  }
  return rows;
}

export function isValidIndianPinCode(pin: string): boolean {
  return /^[1-9][0-9]{5}$/.test(pin.trim());
}

/**
 * Normalizes any Indian mobile number into canonical `+91 XXXXX XXXXX` format,
 * or returns null if invalid.
 */
export function normalizeIndianPhoneNumber(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  let tenDigits = '';
  if (digits.length === 10) {
    tenDigits = digits;
  } else if (digits.length === 11 && digits.startsWith('0')) {
    tenDigits = digits.slice(1);
  } else if (digits.length === 12 && digits.startsWith('91')) {
    tenDigits = digits.slice(2);
  } else {
    return null;
  }
  if (!/^[6-9][0-9]{9}$/.test(tenDigits)) return null;
  return `+91 ${tenDigits.slice(0, 5)} ${tenDigits.slice(5)}`;
}

/**
 * Haversine distance in kilometers between two WGS84 coordinates.
 */
export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}
