
const asyncHandler = require("../middleware/asyncHandler");

exports.list = (Model, options = {}) =>
  asyncHandler(async (req, res) => {
    const filter = options.filter
      ? options.filter(req)
      : {};

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));

    const [data, total] = await Promise.all([
      Model.find(filter)
        .sort(options.sort || { createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),

      Model.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  });

exports.create = (Model, transform) =>
  asyncHandler(async (req, res) => {
    const payload = transform
      ? transform(req)
      : req.body;

    const item = await Model.create(payload);

    res.status(201).json({
      success: true,
      data: item
    });
  });

exports.update = (Model, options = {}) =>
  asyncHandler(async (req, res) => {
    const filter = {
      _id: req.params.id,
      ...(options.filter ? options.filter(req) : {})
    };

    const item = await Model.findOneAndUpdate(
      filter,
      req.body,
      { new: true, runValidators: true }
    );

    if (!item) {
      res.status(404);
      throw new Error("Record not found");
    }

    res.json({
      success: true,
      data: item
    });
  });

exports.remove = (Model, options = {}) =>
  asyncHandler(async (req, res) => {
    const filter = {
      _id: req.params.id,
      ...(options.filter ? options.filter(req) : {})
    };

    const item = await Model.findOneAndDelete(filter);

    if (!item) {
      res.status(404);
      throw new Error("Record not found");
    }

    res.json({
      success: true,
      message: "Deleted successfully"
    });
  });
