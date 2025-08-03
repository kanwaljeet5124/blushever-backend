const catchAsync = require('../../utils/catchAsync');
const { blogService, categoryService, topicService } = require('../../services');
const { fileUploaderService } = require('../../microservices');
const mongoose = require('mongoose');

const addBlog = catchAsync(async (req, res) => {
    const session = await mongoose.startSession();
    if (!session) {
        return res.status(500).json({ message: "Failed to start database session" });
    }
    session.startTransaction();

    let newBlog;
    let uploadedImages;
    let folderName;

    try {
        const {
            title,
            description,
            content,
            video,
            category,
            author,
            topics,
            order,
            isPublished,
            isPopular,
            isFeatured,
            hasImage
        } = req.body;

        const file = req.file;
        // Validate category exists or not if provided
        if (category) {
            const categoryExists = await categoryService.getSingleCategory(category);
            if (!categoryExists) {
                await session.abortTransaction();
                session.endSession();
                return res.status(404).json({ message: "Category not found" });
            }
        }

        // Validate topics if provided
        if (topics && topics.length > 0) {
            const topicsExist = await topicService.getTopicsByFilter({ _id: { $in: topics } });
            if (topicsExist.length !== topics.length) {
                await session.abortTransaction();
                session.endSession();
                return res.status(404).json({ message: "One or more topics not found" });
            }
        }

        // Create the new blog
        newBlog = await blogService.createBlog({
            title,
            description,
            content,
            video,
            category: category || null,
            topics: topics || [],
            author: author || null,
            order: order || 100,
            isPublished: isPublished || false,
            isPopular: isPopular || false,
            isFeatured: isFeatured || false,
            createdBy: req.staff._id,
            lastUpdatedBy: req.staff._id
        }, session);

        // Handle file upload if a file is provided
        if (file) {
            folderName = `blogs/${newBlog._id}`;
            uploadedImages = await fileUploaderService.uploadToSpaces(file, "blog", newBlog.title, folderName);
            console.log(uploadedImages);
            newBlog = await blogService.updateBlog({ _id: newBlog._id }, { image: uploadedImages }, session);
        }

        // Update counts for category if provided
        if (category) {
            await categoryService.updateCategoryCount(category, "INC", session);
        }

        // Commit the transaction
        await session.commitTransaction();
        session.endSession();

        return res.status(200).json({
            status: true,
            data: newBlog,
            message: "Blog added successfully."
        });

    } catch (error) {
        await session.abortTransaction();
        session.endSession();

        console.log("Error adding blog:", error);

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

        // Rollback blog creation if the blog was created
        if (newBlog) {
            console.log("Rolling back blog creation...");
            try {
                await blogService.deleteOneBlog(newBlog._id);
                console.log("Blog deleted successfully.");
            } catch (rollbackError) {
                console.error("Failed to rollback blog creation:", rollbackError);
            }
        }

        res.status(500).json({
            status: false,
            message: error.message
        });
    }
});

const updateBlog = catchAsync(async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const blogId = req.params.blogId;
        
        // Utility function to sanitize undefined values
        const sanitizeValue = (value) => 
            value === "undefined" || value === undefined || value === null || value === "" ? null : value;

        let {
            title,
            description,
            content,
            video,
            category,
            author,
            topics,
            order,
            isPublished,
            isPopular,
            isFeatured,
            hasImage
        } = req.body;

        // Sanitize all relevant fields at once
        category = sanitizeValue(category);
        author = sanitizeValue(author);
        video = sanitizeValue(video);
        topics = Array.isArray(topics) ? topics : [];

        const file = req.file;

        // Parallel database operations - fetch blog and validate dependencies
        const [existingBlog, categoryExists, topicsExist] = await Promise.all([
            blogService.fetchSingleBlogForAdmin(blogId),
            category ? categoryService.getSingleCategory(category) : null,
            topics.length > 0 ? topicService.getTopicsByFilter({ _id: { $in: topics } }) : []
        ]);

        // Validation checks
        if (!existingBlog) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ message: "Blog not found" });
        }

        if (category && !categoryExists) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ message: "Category not found" });
        }

        if (topics.length > 0 && topicsExist.length !== topics.length) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ message: "One or more topics not found" });
        }

        // Determine what actually changed to avoid unnecessary updates
        const existingCategoryId = existingBlog.category?.toString();
        const newCategoryId = category?.toString();
        const categoryChanged = existingCategoryId !== newCategoryId;

        // Build update data object with only changed fields
        const updateData = { lastUpdatedBy: req.staff._id };
        
        // Only include fields that are actually being updated
        if (title !== undefined) updateData.title = title || existingBlog.title;
        if (description !== undefined) updateData.description = description || existingBlog.description;
        if (content !== undefined) updateData.content = content || existingBlog.content;
        if (video !== undefined) updateData.video = video || existingBlog.video;
        if (category !== undefined) updateData.category = category || existingBlog.category;
        if (author !== undefined) updateData.author = author || existingBlog.author;
        if (topics !== undefined) updateData.topics = topics.length > 0 ? topics : existingBlog.topics;
        if (order !== undefined) updateData.order = order || existingBlog.order;
        if (isPublished !== undefined) updateData.isPublished = isPublished;
        if (isPopular !== undefined) updateData.isPopular = isPopular;
        if (isFeatured !== undefined) updateData.isFeatured = isFeatured;

        // Prepare parallel operations
        const operations = [];

        // Handle file upload if a new file is provided
        if (file) {
            const folderName = `blogs/${blogId}`;
            
            // Start file upload (can be done in parallel with other operations)
            const uploadPromise = fileUploaderService.uploadToSpaces(file, "blog", updateData.title || existingBlog.title, folderName);
            
            // Delete old images if they exist (can be done in parallel)
            if (existingBlog.image) {
                const imageKeys = Object.values(existingBlog.image).map((variant) => variant.key);
                operations.push(fileUploaderService.deleteFromSpaces(imageKeys));
            }
            
            operations.push(uploadPromise);
        }
        else if(hasImage.toLowerCase() === "false"){
            if (existingBlog.image) {
                const imageKeys = Object.values(existingBlog.image).map((variant) => variant.key);
                operations.push(fileUploaderService.deleteFromSpaces(imageKeys));
            }
            updateData.image = null;
        }

        // Handle category count updates if category changed
        if (categoryChanged) {
            if (existingBlog.category) {
                operations.push(categoryService.updateCategoryCount(existingBlog.category, "DEC", session));
            }
            if (category) {
                operations.push(categoryService.updateCategoryCount(category, "INC", session));
            }
        }

        // Execute all parallel operations
        const results = await Promise.all(operations);
        
        // If file was uploaded, get the result and add to update data
        if (file) {
            const uploadResultIndex = existingBlog.image ? 1 : 0; // Account for delete operation
            updateData.image = results[uploadResultIndex];
        }

        // Update the blog (only if there are actual changes)
        if (Object.keys(updateData).length > 1) { // More than just lastUpdatedBy
            const updatedBlog = await blogService.updateBlog(
                { _id: blogId },
                updateData,
                session
            );

            await session.commitTransaction();
            session.endSession();

            return res.status(200).json({
                status: true,
                data: updatedBlog,
                message: "Blog updated successfully."
            });
        } else {
            // No changes to make
            await session.commitTransaction();
            session.endSession();

            return res.status(200).json({
                status: true,
                data: existingBlog,
                message: "No changes detected."
            });
        }
    } catch (error) {
        await session.abortTransaction();
        session.endSession();

        console.log("Error updating blog:", error);

        res.status(500).json({
            status: false,
            message: error.message
        });
    }
});

const getAllBlogs = catchAsync(async (req, res) => {
    try{
        const {data, pagination} =  await blogService.fetchAllBlogsForAdmin(req);
        res.status(200).send({
            status: true,
            data,
            pagination,
            message: "Blogs fetched successfully."
        });
    }
    catch(e){
        console.log(e);
        res.status(500).send({
            status: false,
            message: "Error while fetching the blogs."
        });
    }
});

const deleteBlog = catchAsync(async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const blogId = req.params.blogId;

        // Check if blog exists
        const blogToDelete = await blogService.fetchSingleBlogForAdmin(blogId);
        if (!blogToDelete) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({
                status: false,
                message: "Blog not found"
            });
        }

       
        // Update category count (decrement) if blog had a category
        if (blogToDelete.category) {
            if(blogToDelete.isDeleted){
                await categoryService.updateCategoryCount(blogToDelete.category, "INC", session);
            }
            else{
                await categoryService.updateCategoryCount(blogToDelete.category, "DEC", session);
            }
        }

        // Delete the blog document
        await blogService.updateBlog(
            { _id: blogId },
            {isDeleted: !blogToDelete.isDeleted},
            session
        );

        await session.commitTransaction();
        session.endSession();

        return res.status(200).json({
            status: true,
            message: "Blog moved to trash."
        });

    } catch (error) {
        await session.abortTransaction();
        session.endSession();

        console.error("Error deleting blog:", error);

        return res.status(500).json({
            status: false,
            message: error.message || "Failed to delete blog"
        });
    }
});

const getSingleBlog = catchAsync(async (req, res) => {
    try{
        const blogId = req.params.blogId;
        const data =  await blogService.fetchSingleBlogForAdmin(blogId);
        if(data){
            res.status(200).send({
                status: true,
                data,
                message: "Blog fetched successfully."
            });
        }
        else{
            res.status(404).send({
                status: true,
                data,
                message: "Blog not found."
            });
        }
    }
    catch(e){
        console.log(e);
        res.status(500).send({
            status: false,
            message: "Error while fetching the blogs."
        });
    }
});

module.exports = {
    addBlog,
    getAllBlogs,
    updateBlog,
    deleteBlog,
    getSingleBlog
};