const catchAsync = require('../../utils/catchAsync');
const {productService, categoryService} = require('../../services');
const {fileUploaderService} = require('../../microservices')
const mongoose = require('mongoose');
const httpStatus = require('http-status');

const addProduct = catchAsync(async (req, res) => {
  const session = await mongoose.startSession();
  if (!session) {
    return res.status(500).json({ message: "Failed to start database session" });
  }
  session.startTransaction();

  let newProduct;
  let uploadedImages = [];
  let folderName;

  try {
    const {
      name,
      description,
      productVideo,
      categories,
      quantityDetails,
      metadata,
      order
    } = req.body;

    const files = req.files;

    const parseField = (field) => {
      if (typeof field === "string") {
        try {
          return JSON.parse(field);
        } catch (error) {
          return field;
        }
      }
      return field;
    };

    const parsedCategories = parseField(categories);
    const parsedQuantityDetails = parseField(quantityDetails);
    const parsedMetadata = parseField(metadata);

    // Validate categories
    if (parsedCategories && parsedCategories.length > 0) {
      const categoriesExist = await categoryService.getCategoriesByFilter({ _id: { $in: parsedCategories } });
      if (categoriesExist.length !== parsedCategories.length) {
        await session.abortTransaction();
        session.endSession();
        return res.status(404).json({ message: "One or more categories not found" });
      }
    }

    // Create product first
    newProduct = await productService.createProduct({
      name,
      description,
      productVideo,
      categories: parsedCategories,
      quantityDetails: parsedQuantityDetails,
      metadata: parsedMetadata,
      order
    }, session);

    // Upload all files
    if (files && files.length > 0) {
        folderName = `products/${newProduct._id}`;

        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const uploaded = await fileUploaderService.uploadToSpaces(
                file,
                "product",
                `${newProduct.name}-${i + 1}`,
                folderName
            );
            uploadedImages.push(uploaded);
        }

        await productService.updateProduct({ _id: newProduct._id }, { images: uploadedImages }, session);
    }

    // Update category counts
    if (parsedCategories && parsedCategories.length > 0) {
      for (const categoryId of parsedCategories) {
        await categoryService.updateCategoryCount(categoryId, "INC", session);
      }
    }

    await session.commitTransaction();
    session.endSession();

    return res.status(200).json({
      status: true,
      data: newProduct,
      message: "Product added successfully."
    });

  } catch (error) {
    await session.abortTransaction();
    session.endSession();

    console.log("Error adding product:", error);

    // Rollback file upload
    if (uploadedImages.length > 0 && folderName) {
      console.log("Rolling back file upload...");
      try {
        const allKeys = uploadedImages.flatMap(image =>
          Object.values(image).map(variant => variant.key)
        );
        await fileUploaderService.deleteFromSpaces(allKeys);
        await fileUploaderService.deleteFolderFromSpaces(folderName);
        console.log("Files deleted successfully.");
      } catch (rollbackError) {
        console.error("Failed to rollback file upload:", rollbackError);
      }
    }

    if (newProduct) {
      console.log("Rolling back product creation...");
      try {
        await productService.deleteProduct(newProduct._id);
        console.log("Product deleted successfully.");
      } catch (rollbackError) {
        console.error("Failed to rollback product creation:", rollbackError);
      }
    }

    res.status(500).json({
      status: false,
      message: error.message
    });
  }
});


const getAllProducts = catchAsync(async (req, res) => {
    try{
        const {data, pagination} =  await productService.fetchAllProducts(req);
        res.status(200).json({
            status: true,
            data,
            pagination,
            message: "Products fetched successfully."
        });
    }
    catch(e){
        console.log(e);
        res.status(500).json({
            status: false,
            message: "Error while fetching the products."
        });
    }
});

const getOneProduct = catchAsync(async (req, res) => {
    try{
        const productId = req.params.productId;
        const product =  await productService.getProductById(productId);
        if(product){
            res.status(200).json({
                status: true,
                data: product
            });
        }
        else{
            res.status(404).json({
                status: false,
                message: "No product found."
            });
        }
    }
    catch(e){
        console.log(e);
        res.status(500).json({
            status: false,
            message: "Error while fetching the product."
        });
    }
});

const softDeleteProduct = catchAsync(async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    let existingProduct;

    try {
        const productId = req.params.productId;

        existingProduct = await productService.getProductById(productId, session);
        if (!existingProduct) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ message: "Product not found" });
        }

        if (existingProduct.categories && existingProduct.categories.length > 0) {
            for (const categoryId of existingProduct.categories) {
                if(existingProduct.isDeleted){
                    await categoryService.updateCategoryCount(categoryId, "INC", session);
                }
                else{
                    await categoryService.updateCategoryCount(categoryId, "DEC", session);
                }
            }
        }

        const updateDeleteStatus = !existingProduct.isDeleted;
        await productService.updateProduct(productId, {isDeleted: updateDeleteStatus}, session)

        await session.commitTransaction();
        session.endSession();

        return res.status(200).json({
            status: true,
            message: "Product moved to trash successfully."
        });

    } catch (error) {
        await session.abortTransaction();
        session.endSession();
        res.status(500).json({
            status: false,
            message: error.message
        });
    }
});

const editProduct = catchAsync(async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    let existingProduct;
    let updatedProduct;
    let uploadedImages;
    let folderName;

    let addedCategories = [];
    let removedCategories = [];

    try {
        const productId = req.params.id;
        const {
            name,
            hasImage,
            description,
            productVideo,
            categories,
            quantityDetails,
            metadata,
            order,
            isPublished,
            isPopular,
            isFeatured
        } = req.body;

        const file = req.file;

        console.log("hasImage ", hasImage);
        console.log("hasImage ", typeof hasImage);

        // Fetch the existing product
        existingProduct = await productService.getProductById(productId, session);
        if (!existingProduct) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({
                status: false,
                message: "Product not found."
            });
        }

        // Helper function to parse fields
        const parseField = (field) => {
            if (typeof field === "string") {
                try {
                    return JSON.parse(field);
                } catch (error) {
                    return field;
                }
            }
            return field;
        };

        // Parse fields
        const parsedCategories = parseField(categories);
        const parsedQuantityDetails = parseField(quantityDetails);
        const parsedMetadata = parseField(metadata);

        // Validate categories if provided
        if (parsedCategories !== undefined && parsedCategories.length > 0) {
            const categoriesExist = await categoryService.getCategoriesByFilter({ _id: { $in: parsedCategories } });
            if (categoriesExist.length !== parsedCategories.length) {
                await session.abortTransaction();
                session.endSession();
                return res.status(404).json({
                    status: false,
                    message: "One or more categories not found"
                });
            }
        }

        // Compare and update categories if provided
        if (parsedCategories !== undefined) {
            const existingCategories = existingProduct.categories || [];
            const newCategories = Array.isArray(parsedCategories) ? parsedCategories : [];
            addedCategories = newCategories.filter((cat) => !existingCategories.includes(cat));
            removedCategories = existingCategories.filter((cat) => !newCategories.includes(cat));

            if (addedCategories.length > 0) {
                for (const categoryId of addedCategories) {
                    await categoryService.updateCategoryCount(categoryId, "INC", session);
                }
            }

            if (removedCategories.length > 0) {
                for (const categoryId of removedCategories) {
                    await categoryService.updateCategoryCount(categoryId, "DEC", session);
                }
            }
        }

        // Decide the video input
        const normalizedProductVideo = (productVideo === undefined || productVideo.trim() === "") ? null : productVideo.trim();

        // Prepare the update object
        const updateData = {};
        if (name !== undefined) updateData.name = name;
        if (description !== undefined) updateData.description = description;
        if (productVideo !== undefined) updateData.productVideo = normalizedProductVideo;
        if (parsedCategories !== undefined) updateData.categories = parsedCategories;
        if (parsedQuantityDetails !== undefined) updateData.quantityDetails = parsedQuantityDetails;
        if (parsedMetadata !== undefined) updateData.metadata = parsedMetadata;
        if (order !== undefined) updateData.order = order;
        if (isPublished !== undefined) updateData.isPublished = isPublished;
        if (isPopular !== undefined) updateData.isPopular = isPopular;
        if (isFeatured !== undefined) updateData.isFeatured = isFeatured;
        updateData.lastUpdatedBy = req.staff._id; // Always update lastUpdatedBy

        // Update the product
        updatedProduct = await productService.updateProduct(productId, updateData, session);

        // Handle file upload if a file is provided
        if (file) {
            if (updatedProduct.images && updatedProduct.images.length > 0) {
                folderName = `products/${updatedProduct._id}`;
                // Delete existing images
                for (const image of updatedProduct.images) {
                    if (image && typeof image === 'object') {
                        const imageKeys = Object.values(image).map((variant) => variant.key);
                        await fileUploaderService.deleteFromSpaces(imageKeys);
                    }
                }
                await fileUploaderService.deleteFolderFromSpaces(folderName);
            }

            folderName = `products/${updatedProduct._id}`;
            uploadedImages = await fileUploaderService.uploadToSpaces(file, "product", updatedProduct.name, folderName);
            updatedProduct = await productService.updateProduct({ _id: updatedProduct._id }, { images: [uploadedImages] }, session);
        }
        else if(hasImage && hasImage.toLowerCase() === "false"){
            if (updatedProduct.images && updatedProduct.images.length > 0) {
                folderName = `products/${updatedProduct._id}`;
                // Delete existing images
                for (const image of updatedProduct.images) {
                    if (image && typeof image === 'object') {
                        const imageKeys = Object.values(image).map((variant) => variant.key);
                        await fileUploaderService.deleteFromSpaces(imageKeys);
                    }
                }
                await fileUploaderService.deleteFolderFromSpaces(folderName);
            }
            updatedProduct = await productService.updateProduct({ _id: updatedProduct._id }, { images: [] }, session);
        }

        // Commit the transaction
        await session.commitTransaction();
        session.endSession();

        return res.status(200).json({
            status: true,
            data: updatedProduct,
            message: "Product updated successfully."
        });

    } catch (error) {
        await session.abortTransaction();
        session.endSession();
        console.log("Error updating product:", error);

        // Rollback file upload if files were uploaded
        if (uploadedImages && folderName) {
            console.log("Rolling back file upload...");
            try {
                const imageKeys = Object.values(uploadedImages).map((variant) => variant.key);
                await fileUploaderService.deleteFromSpaces(imageKeys);
                await fileUploaderService.deleteFolderFromSpaces(folderName);
                console.log("Files deleted successfully.");
            } catch (rollbackError) {
                console.error("Failed to rollback file upload:", rollbackError);
            }
        }

        // Rollback count updates if the product was updated
        if (existingProduct) {
            console.log("Rolling back count updates...");
            if (addedCategories.length > 0) {
                for (const categoryId of addedCategories) {
                    await categoryService.updateCategoryCount(categoryId, "DEC");
                }
            }
            if (removedCategories.length > 0) {
                for (const categoryId of removedCategories) {
                    await categoryService.updateCategoryCount(categoryId, "INC");
                }
            }
        }

        res.status(500).json({
            status: false,
            message: error.message
        });
    }
});

module.exports = {
    addProduct,
    getAllProducts,
    getOneProduct,
    softDeleteProduct,
    editProduct
}