/*
 * Word lists for fake people, companies and addresses in two locales:
 * "intl" (International: United States and United Kingdom formats with
 * fictional phone ranges) and "pk" (Pakistan).
 */
(function (root, factory) {
  var ns = (root.LoremIpsumFiller = root.LoremIpsumFiller || {});
  ns.data = factory();
  if (typeof module === 'object' && module.exports) module.exports = ns.data;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var intl = {
    id: 'intl',
    label: 'International',
    firstNames: {
      male: ['James', 'Liam', 'Noah', 'Lucas', 'Mateo', 'Daniel', 'Samuel', 'Felix', 'Rafael', 'Kenji', 'Hiroshi', 'Arjun', 'Omar', 'Ivan', 'Lars', 'Chen', 'Diego', 'Kwame', 'Tomas', 'Elijah'],
      female: ['Olivia', 'Emma', 'Ava', 'Mia', 'Sofia', 'Chloe', 'Hannah', 'Aiko', 'Yuki', 'Amara', 'Priya', 'Leila', 'Nadia', 'Elena', 'Ingrid', 'Mei', 'Lucia', 'Zara', 'Anika', 'Grace']
    },
    lastNames: ['Smith', 'Johnson', 'Garcia', 'Martinez', 'Nguyen', 'Kim', 'Tanaka', 'Okafor', 'Rossi', 'Silva', 'Novak', 'Larsen', 'Kowalski', 'Mensah', 'Haddad', 'Patel', 'Sato', 'Dubois', 'Schmidt', 'Andersen', 'Fernandes', 'Cohen', 'Walker', 'Bennett', 'Murphy'],
    streets: ['Maple Street', 'Oak Avenue', 'Station Road', 'Elm Drive', 'High Street', 'Park Lane', 'Cedar Court', 'Lakeview Road', 'River Road', 'Church Street', 'Mill Lane', 'Willow Way', 'Hillside Avenue', 'Queens Road', 'Market Street'],
    line2: ['Apartment {n}', 'Suite {n}', 'Unit {n}', 'Flat {n}', 'Floor {n}'],
    // Each place carries everything a consistent address and phone number need.
    places: [
      { country: 'United States', code: 'US', city: 'Austin', state: 'Texas', stateCode: 'TX', zip: '787', area: '512' },
      { country: 'United States', code: 'US', city: 'Denver', state: 'Colorado', stateCode: 'CO', zip: '802', area: '303' },
      { country: 'United States', code: 'US', city: 'Portland', state: 'Oregon', stateCode: 'OR', zip: '972', area: '503' },
      { country: 'United States', code: 'US', city: 'Columbus', state: 'Ohio', stateCode: 'OH', zip: '432', area: '614' },
      { country: 'United States', code: 'US', city: 'Seattle', state: 'Washington', stateCode: 'WA', zip: '981', area: '206' },
      { country: 'United States', code: 'US', city: 'Chicago', state: 'Illinois', stateCode: 'IL', zip: '606', area: '312' },
      { country: 'United Kingdom', code: 'GB', city: 'Manchester', state: 'Greater Manchester', outward: ['M1', 'M2', 'M3', 'M4'] },
      { country: 'United Kingdom', code: 'GB', city: 'Leeds', state: 'West Yorkshire', outward: ['LS1', 'LS2', 'LS6'] },
      { country: 'United Kingdom', code: 'GB', city: 'Bristol', state: 'Bristol', outward: ['BS1', 'BS2', 'BS8'] },
      { country: 'United Kingdom', code: 'GB', city: 'Edinburgh', state: 'City of Edinburgh', outward: ['EH1', 'EH2', 'EH3'] },
      { country: 'United Kingdom', code: 'GB', city: 'Cardiff', state: 'Cardiff', outward: ['CF10', 'CF11', 'CF24'] }
    ],
    companyStart: ['Blue', 'North', 'Bright', 'Silver', 'Green', 'Swift', 'Cedar', 'Summit', 'Harbor', 'Pixel', 'Granite', 'Lumen'],
    companyEnd: ['Labs', 'Works', 'Studio', 'Systems', 'Digital', 'Solutions', 'Partners', 'Analytics'],
    companySuffix: ['', '', ' Inc.', ' LLC', ' Ltd'],
    jobTitles: ['Software Engineer', 'Product Designer', 'Marketing Manager', 'Accountant', 'Data Analyst', 'Project Coordinator', 'Customer Success Lead', 'QA Engineer', 'Content Writer', 'Operations Manager', 'Frontend Developer', 'HR Generalist']
  };

  var pk = {
    id: 'pk',
    label: 'Pakistani',
    firstNames: {
      male: ['Muhammad', 'Ahmed', 'Ali', 'Hamza', 'Usman', 'Bilal', 'Hassan', 'Zain', 'Fahad', 'Asad', 'Imran', 'Faisal', 'Saad', 'Omer', 'Danish', 'Talha', 'Haris', 'Junaid', 'Waqas', 'Shahzaib'],
      female: ['Ayesha', 'Fatima', 'Zainab', 'Sana', 'Hira', 'Maryam', 'Mahnoor', 'Iqra', 'Areeba', 'Sara', 'Amna', 'Hafsa', 'Noor', 'Rabia', 'Mehwish', 'Kinza', 'Anam', 'Sadia', 'Laiba', 'Eman']
    },
    lastNames: ['Khan', 'Ahmed', 'Malik', 'Butt', 'Qureshi', 'Siddiqui', 'Chaudhry', 'Sheikh', 'Raza', 'Hussain', 'Mirza', 'Abbasi', 'Baig', 'Javed', 'Iqbal', 'Shah', 'Rana', 'Memon', 'Baloch', 'Awan'],
    line2: ['Flat {n}', 'Floor {n}', 'Office {n}', 'Shop {n}'],
    places: [
      { country: 'Pakistan', code: 'PK', city: 'Karachi', state: 'Sindh', postal: ['74000', '74200', '74400', '74600', '75300', '75500', '75600'], areas: ['Gulshan-e-Iqbal Block 13-D', 'DHA Phase 6', 'Clifton Block 5', 'North Nazimabad Block H', 'Gulistan-e-Jauhar Block 15', 'PECHS Block 2'] },
      { country: 'Pakistan', code: 'PK', city: 'Lahore', state: 'Punjab', postal: ['54000', '54600', '54700', '54770', '54792'], areas: ['Model Town', 'Gulberg III', 'Johar Town Block G', 'DHA Phase 5', 'Wapda Town', 'Faisal Town'] },
      { country: 'Pakistan', code: 'PK', city: 'Islamabad', state: 'Islamabad Capital Territory', postal: ['44000', '44220', '44230'], areas: ['F-7/2', 'G-11/3', 'E-11/4', 'I-8/4', 'F-10/1'] },
      { country: 'Pakistan', code: 'PK', city: 'Rawalpindi', state: 'Punjab', postal: ['46000', '46300'], areas: ['Satellite Town', 'Bahria Town Phase 4', 'Saddar', 'Chaklala Scheme III'] },
      { country: 'Pakistan', code: 'PK', city: 'Faisalabad', state: 'Punjab', postal: ['38000', '38090'], areas: ['Madina Town', 'Peoples Colony', 'Gulberg'] },
      { country: 'Pakistan', code: 'PK', city: 'Multan', state: 'Punjab', postal: ['60000', '60700'], areas: ['Gulgasht Colony', 'Cantt', 'Shah Rukn-e-Alam Colony'] },
      { country: 'Pakistan', code: 'PK', city: 'Peshawar', state: 'Khyber Pakhtunkhwa', postal: ['25000', '25100'], areas: ['Hayatabad Phase 3', 'University Town', 'Saddar'] },
      { country: 'Pakistan', code: 'PK', city: 'Quetta', state: 'Balochistan', postal: ['87300'], areas: ['Jinnah Town', 'Satellite Town', 'Samungli Road'] },
      { country: 'Pakistan', code: 'PK', city: 'Hyderabad', state: 'Sindh', postal: ['71000'], areas: ['Latifabad Unit 7', 'Qasimabad', 'Saddar'] },
      { country: 'Pakistan', code: 'PK', city: 'Sialkot', state: 'Punjab', postal: ['51310'], areas: ['Cantt', 'Model Town', 'Paris Road'] }
    ],
    // Mobile network codes in the 03XX range (Jazz, Zong, Ufone, Telenor).
    mobilePrefixes: ['300', '301', '302', '303', '304', '305', '306', '307', '308', '309', '310', '311', '312', '313', '314', '315', '316', '320', '321', '322', '323', '324', '330', '331', '332', '333', '334', '335', '336', '340', '341', '342', '343', '344', '345', '346', '347'],
    companyStart: ['Indus', 'Ravi', 'Margalla', 'Chenab', 'Jhelum', 'Kaghan', 'Hunza', 'Thar', 'Mehran', 'Saif'],
    companyEnd: ['Technologies', 'Traders', 'Software House', 'Textiles', 'Enterprises', 'Solutions', 'Digital', 'Logistics'],
    companySuffix: ['', ' (Pvt) Ltd', ' (Pvt) Ltd'],
    jobTitles: ['Software Engineer', 'Laravel Developer', 'Graphic Designer', 'Accounts Officer', 'Sales Executive', 'Digital Marketing Executive', 'Teacher', 'Customer Support Representative', 'Project Manager', 'HR Officer', 'Business Analyst', 'Content Writer']
  };

  var emailDomains = ['example.com', 'example.org', 'example.net'];

  return {
    locales: { intl: intl, pk: pk },
    emailDomains: emailDomains,
    get: function (id) {
      return id === 'pk' ? pk : intl;
    }
  };
});
