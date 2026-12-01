// 404 Not Found Middleware
export const notFound = (req, res, next) => {
  const error = new Error(`API endpoint Not Found - [${req.method}] ${req.originalUrl}`);
  res.status(404);
  next(error);
};

// Global Error Handler Middleware
export const errorHandler = (err, req, res, next) => {
  // Handle MongoDB E11000 duplicate key errors gracefully with structured conflict payload
  if (err?.code === 11000 || (err?.message && err.message.includes('E11000'))) {
    const keyField = err.keyValue ? Object.keys(err.keyValue).find((k) => k !== 'hospitalId') || Object.keys(err.keyValue)[0] : 'Record';
    const keyVal = err.keyValue ? err.keyValue[keyField] : '';
    const fieldLabels = {
      email: 'Email Address',
      phone: 'Phone Number',
      phoneNumber: 'Phone Number',
      registrationNumber: 'Medical License / Registration Number',
      hospitalCode: 'Hospital Code',
      slug: 'Hospital URL Slug',
      name: 'Name / Service Title',
      employeeId: 'Employee ID',
      globalPatientId: 'Global Patient ID'
    };
    const label = fieldLabels[keyField] || keyField;
    return res.status(409).json({
      code: 'DUPLICATE_ENTRY',
      field: label,
      value: keyVal ? String(keyVal) : undefined,
      message: `${label}${keyVal ? ` "${keyVal}"` : ''} already exists in the system. Please provide a unique value.`
    });
  }

  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  
  res.status(statusCode).json({
    message: err.message,
    stack: process.env.NODE_ENV === 'production' ? null : err.stack
  });
};
