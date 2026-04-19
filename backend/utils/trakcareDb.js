/**
 * TrakCare Database Connection Utility
 * Connects to InterSystems IRIS via ODBC for reading Babies and Orders
 */

const odbc = require('odbc');

// TrakCare ODBC Configuration
const TRAKCARE_CONFIG = {
  connectionString: process.env.TRAKCARE_CONNECTION_STRING || `
    DRIVER={InterSystems IRIS ODBC35};
    SERVER=${process.env.TRAKCARE_HOST || '100.96.26.65'};
    PORT=${process.env.TRAKCARE_PORT || '56772'};
    DATABASE=${process.env.TRAKCARE_DATABASE || 'TRAK'};
    UID=${process.env.TRAKCARE_USER || 'mekc-skumar'};
    PWD=${process.env.TRAKCARE_PASSWORD || ''};
  `
};

// Connection pool
let pool = null;
let isConnected = false;

// Mock data for testing when TrakCare is not available
const MOCK_BABIES = [
  { patientId: 'P001', mrn: 'MRN001234', firstName: 'Baby', lastName: 'Ahmed', dateOfBirth: '2025-01-15', gender: 'male', motherName: 'Fatima Ahmed', motherMrn: 'MRNM001', room: '101', bed: 'A', admissionDate: '2025-01-15', isActive: 1 },
  { patientId: 'P002', mrn: 'MRN001235', firstName: 'Baby', lastName: 'Khan', dateOfBirth: '2025-01-18', gender: 'female', motherName: 'Ayesha Khan', motherMrn: 'MRNM002', room: '102', bed: 'B', admissionDate: '2025-01-18', isActive: 1 },
  { patientId: 'P003', mrn: 'MRN001236', firstName: 'Baby', lastName: 'Hassan', dateOfBirth: '2025-01-20', gender: 'male', motherName: 'Sara Hassan', motherMrn: 'MRNM003', room: '103', bed: 'A', admissionDate: '2025-01-20', isActive: 1 },
  { patientId: 'P004', mrn: 'MRN001237', firstName: 'Baby', lastName: 'Ali', dateOfBirth: '2025-01-22', gender: 'female', motherName: 'Maryam Ali', motherMrn: 'MRNM004', room: '104', bed: 'C', admissionDate: '2025-01-22', isActive: 1 },
  { patientId: 'P005', mrn: 'MRN001238', firstName: 'Baby', lastName: 'Rahman', dateOfBirth: '2025-01-25', gender: 'male', motherName: 'Nadia Rahman', motherMrn: 'MRNM005', room: '105', bed: 'B', admissionDate: '2025-01-25', isActive: 1 },
];

const MOCK_ORDERS = [
  { orderId: 'ORD001', patientMrn: 'MRN001234', patientName: 'Baby Ahmed', patientId: 'P001', orderType: 'Feeding', feedingType: 'Breast Milk', volume: 30, frequency: 'Every 3 hours', route: 'Oral', orderedBy: 'Dr. Smith', orderedAt: '2025-01-15T08:00:00', status: 'Active', notes: 'Start with 30ml' },
  { orderId: 'ORD002', patientMrn: 'MRN001235', patientName: 'Baby Khan', patientId: 'P002', orderType: 'Feeding', feedingType: 'Formula', volume: 45, frequency: 'Every 3 hours', route: 'NG Tube', orderedBy: 'Dr. Johnson', orderedAt: '2025-01-18T09:00:00', status: 'Active', notes: 'Monitor tolerance' },
  { orderId: 'ORD003', patientMrn: 'MRN001236', patientName: 'Baby Hassan', patientId: 'P003', orderType: 'Feeding', feedingType: 'Breast Milk', volume: 60, frequency: 'Every 4 hours', route: 'Oral', orderedBy: 'Dr. Williams', orderedAt: '2025-01-20T10:00:00', status: 'Active', notes: 'Full feeds' },
];

/**
 * Initialize ODBC connection pool
 */
const connect = async () => {
  try {
    if (!pool) {
      pool = await odbc.pool(TRAKCARE_CONFIG.connectionString);
      isConnected = true;
      console.log('✓ TrakCare (InterSystems IRIS) connected successfully');
    }
    return pool;
  } catch (error) {
    console.error('✗ TrakCare connection failed:', error.message);
    isConnected = false;
    throw error;
  }
};

/**
 * Check if TrakCare is connected
 */
const isTrakCareConnected = () => isConnected;

/**
 * Execute query on TrakCare
 */
const query = async (sqlQuery, params = []) => {
  try {
    const connection = await connect();
    
    // Replace @param placeholders with actual values for ODBC
    let finalQuery = sqlQuery;
    params.forEach((param, index) => {
      const placeholder = `@param${index}`;
      const value = typeof param === 'string' ? `'${param.replace(/'/g, "''")}'` : param;
      finalQuery = finalQuery.replace(placeholder, value);
    });
    
    const result = await connection.query(finalQuery);
    return result;
  } catch (error) {
    console.error('TrakCare query error:', error.message);
    throw error;
  }
};

/**
 * Get all babies from TrakCare
 */
const getBabies = async (filters = {}) => {
  try {
    // Try to query TrakCare first
    let sqlQuery = `
      SELECT 
        BabyID as patientId,
        MRN as mrn,
        FirstName as firstName,
        LastName as lastName,
        DateOfBirth as dateOfBirth,
        Gender as gender,
        MotherName as motherName,
        MotherMRN as motherMrn,
        Room as room,
        Bed as bed,
        AdmissionDate as admissionDate,
        IsActive as isActive
      FROM Custom_MEKC_INT_Operational.MilkTrackerBabies
      WHERE 1=1
    `;

    const params = [];
    let paramIndex = 0;

    if (filters.isActive !== undefined) {
      sqlQuery += ` AND IsActive = @param${paramIndex}`;
      params.push(filters.isActive ? 1 : 0);
      paramIndex++;
    }

    if (filters.search) {
      sqlQuery += ` AND (
        FirstName LIKE @param${paramIndex} OR 
        LastName LIKE @param${paramIndex} OR 
        MRN LIKE @param${paramIndex} OR
        MotherName LIKE @param${paramIndex}
      )`;
      params.push(`%${filters.search}%`);
      paramIndex++;
    }

    if (filters.mrn) {
      sqlQuery += ` AND MRN = @param${paramIndex}`;
      params.push(filters.mrn);
      paramIndex++;
    }

    sqlQuery += ' ORDER BY FirstName, LastName';

    // Add pagination for IRIS
    if (filters.limit) {
      const offset = (parseInt(filters.page || 1) - 1) * parseInt(filters.limit);
      sqlQuery += ` OFFSET ${offset} ROWS FETCH NEXT ${parseInt(filters.limit)} ROWS ONLY`;
    }

    return await query(sqlQuery, params);
  } catch (error) {
    console.log('⚠ TrakCare query failed, using mock data');
    // Return filtered mock data
    let result = [...MOCK_BABIES];
    
    if (filters.isActive !== undefined) {
      result = result.filter(b => b.isActive === (filters.isActive ? 1 : 0));
    }
    
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      result = result.filter(b => 
        b.firstName.toLowerCase().includes(searchLower) ||
        b.lastName.toLowerCase().includes(searchLower) ||
        b.mrn.toLowerCase().includes(searchLower) ||
        b.motherName.toLowerCase().includes(searchLower)
      );
    }
    
    if (filters.mrn) {
      result = result.filter(b => b.mrn === filters.mrn);
    }
    
    return result;
  }
};

/**
 * Get baby by MRN
 */
const getBabyByMRN = async (mrn) => {
  try {
    const sqlQuery = `
      SELECT 
        BabyID as patientId,
        MRN as mrn,
        FirstName as firstName,
        LastName as lastName,
        DateOfBirth as dateOfBirth,
        Gender as gender,
        MotherName as motherName,
        MotherMRN as motherMrn,
        Room as room,
        Bed as bed,
        AdmissionDate as admissionDate,
        IsActive as isActive
      FROM Custom_MEKC_INT_Operational.MilkTrackerBabies
      WHERE MRN = @param0
    `;

    const result = await query(sqlQuery, [mrn]);
    return result[0] || null;
  } catch (error) {
    console.log('⚠ TrakCare query failed, using mock data');
    return MOCK_BABIES.find(b => b.mrn === mrn) || null;
  }
};

/**
 * Get all orders from TrakCare
 */
const getOrders = async (filters = {}) => {
  try {
    let sqlQuery = `
      SELECT 
        OrderID as orderId,
        PatientMRN as patientMrn,
        PatientName as patientName,
        PatientID as patientId,
        OrderType as orderType,
        FeedingType as feedingType,
        Volume as volume,
        Frequency as frequency,
        Route as route,
        OrderedBy as orderedBy,
        OrderedAt as orderedAt,
        Status as status,
        Notes as notes
      FROM Custom_MEKC_INT_Operational.MilkTrackerBabiesOrders
      WHERE 1=1
    `;

    const params = [];
    let paramIndex = 0;

    if (filters.patientMrn) {
      sqlQuery += ` AND PatientMRN = @param${paramIndex}`;
      params.push(filters.patientMrn);
      paramIndex++;
    }

    if (filters.status) {
      sqlQuery += ` AND Status = @param${paramIndex}`;
      params.push(filters.status);
      paramIndex++;
    }

    if (filters.orderId) {
      sqlQuery += ` AND OrderID = @param${paramIndex}`;
      params.push(filters.orderId);
      paramIndex++;
    }

    sqlQuery += ' ORDER BY OrderedAt DESC';

    // Add pagination for IRIS
    if (filters.limit) {
      const offset = (parseInt(filters.page || 1) - 1) * parseInt(filters.limit);
      sqlQuery += ` OFFSET ${offset} ROWS FETCH NEXT ${parseInt(filters.limit)} ROWS ONLY`;
    }

    return await query(sqlQuery, params);
  } catch (error) {
    console.log('⚠ TrakCare query failed, using mock data');
    // Return filtered mock data
    let result = [...MOCK_ORDERS];
    
    if (filters.patientMrn) {
      result = result.filter(o => o.patientMrn === filters.patientMrn);
    }
    
    if (filters.status) {
      result = result.filter(o => o.status === filters.status);
    }
    
    if (filters.orderId) {
      result = result.filter(o => o.orderId === filters.orderId);
    }
    
    return result;
  }
};

/**
 * Get order by ID
 */
const getOrderById = async (orderId) => {
  try {
    const sqlQuery = `
      SELECT 
        OrderID as orderId,
        PatientMRN as patientMrn,
        PatientName as patientName,
        PatientID as patientId,
        OrderType as orderType,
        FeedingType as feedingType,
        Volume as volume,
        Frequency as frequency,
        Route as route,
        OrderedBy as orderedBy,
        OrderedAt as orderedAt,
        Status as status,
        Notes as notes
      FROM Custom_MEKC_INT_Operational.MilkTrackerBabiesOrders
      WHERE OrderID = @param0
    `;

    const result = await query(sqlQuery, [orderId]);
    return result[0] || null;
  } catch (error) {
    console.log('⚠ TrakCare query failed, using mock data');
    return MOCK_ORDERS.find(o => o.orderId === orderId) || null;
  }
};

/**
 * Get orders for a specific patient
 */
const getPatientOrders = async (patientMrn, status = null) => {
  try {
    let sqlQuery = `
      SELECT 
        OrderID as orderId,
        PatientMRN as patientMrn,
        PatientName as patientName,
        PatientID as patientId,
        OrderType as orderType,
        FeedingType as feedingType,
        Volume as volume,
        Frequency as frequency,
        Route as route,
        OrderedBy as orderedBy,
        OrderedAt as orderedAt,
        Status as status,
        Notes as notes
      FROM Custom_MEKC_INT_Operational.MilkTrackerBabiesOrders
      WHERE PatientMRN = @param0
    `;

    const params = [patientMrn];

    if (status) {
      sqlQuery += ' AND Status = @param1';
      params.push(status);
    }

    sqlQuery += ' ORDER BY OrderedAt DESC';

    return await query(sqlQuery, params);
  } catch (error) {
    console.log('⚠ TrakCare query failed, using mock data');
    let result = MOCK_ORDERS.filter(o => o.patientMrn === patientMrn);
    if (status) {
      result = result.filter(o => o.status === status);
    }
    return result;
  }
};

/**
 * Close TrakCare connection
 */
const close = async () => {
  try {
    if (pool) {
      await pool.close();
      pool = null;
      isConnected = false;
      console.log('TrakCare connection closed');
    }
  } catch (error) {
    console.error('Error closing TrakCare connection:', error);
  }
};

module.exports = {
  connect,
  query,
  getBabies,
  getBabyByMRN,
  getOrders,
  getOrderById,
  getPatientOrders,
  close,
  isTrakCareConnected
};
